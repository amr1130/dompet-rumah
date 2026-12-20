import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Bell, CalendarDays, ChevronRight, CircleUserRound, CreditCard,
  House, LayoutGrid, Pencil, Plus, Search, Settings, ShoppingBasket,
  Target, Trash2, UserRound, X,
} from 'lucide-react'
import './App.css'

const ringgit = (value) =>
  new Intl.NumberFormat('ms-MY', {
    style: 'currency',
    currency: 'MYR',
    minimumFractionDigits: 0,
  }).format(value)

const defaultCommitments = [
  { id: 1, name: 'Sewa rumah', due: 5, amount: 850, paid: true, icon: 'house', color: '#7256f7' },
  { id: 2, name: 'Bil elektrik', due: 12, amount: 180, paid: false, icon: 'zap', color: '#ffb85c' },
  { id: 3, name: 'Internet', due: 15, amount: 119, paid: false, icon: 'wifi', color: '#52b69a' },
]

const defaultShopping = [
  { id: 1, name: 'Ayam, 2 kg', category: 'Makanan', amount: 18, checked: false },
  { id: 2, name: 'Berus gigi', category: 'Keperluan', amount: 8, checked: true },
  { id: 3, name: 'Susu & roti', category: 'Sarapan', amount: 12, checked: false },
]

function getMonthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function isValidMonth(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}$/.test(value)) return false
  const month = Number(value.slice(5))
  return month >= 1 && month <= 12
}

function getMonthDefaultDate(month, today = new Date()) {
  if (month === getMonthKey(today)) {
    return `${month}-${String(today.getDate()).padStart(2, '0')}`
  }
  return `${month}-01`
}

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

function normalizeShopping(items, fallbackDate) {
  return items.map((item) => ({
    ...item,
    amount: Number(item.amount),
    date: isValidDate(item.date) ? item.date : fallbackDate,
  }))
}

function formatShoppingDate(value) {
  return new Intl.DateTimeFormat('ms-MY', { day: 'numeric', month: 'short', year: 'numeric' })
    .format(new Date(`${value}T00:00:00`))
}

function getNextDueDate(day, today = new Date()) {
  if (!Number.isInteger(day) || day < 1 || day > 31) return null
  const monthEnd = (year, month) => new Date(year, month + 1, 0).getDate()
  let year = today.getFullYear()
  let month = today.getMonth()
  const due = new Date(year, month, Math.min(day, monthEnd(year, month)))
  const todayStart = new Date(year, month, today.getDate())
  if (due < todayStart) {
    month += 1
    if (month > 11) {
      month = 0
      year += 1
    }
  }
  return new Date(year, month, Math.min(day, monthEnd(year, month)))
}

function daysUntilDue(day, today = new Date()) {
  const due = getNextDueDate(day, today)
  if (!due) return Number.POSITIVE_INFINITY
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.round((due - todayStart) / 86400000)
}

function formatDueDate(day, today = new Date()) {
  const date = getNextDueDate(day, today)
  return date ? new Intl.DateTimeFormat('ms-MY', { day: 'numeric', month: 'short' }).format(date) : 'Tarikh belum ditetapkan'
}

function formatMonthDueDate(day, month) {
  if (!Number.isInteger(day) || day < 1 || day > 31 || !isValidMonth(month)) return 'Tarikh belum ditetapkan'
  const [year, monthNumber] = month.split('-').map(Number)
  const lastDay = new Date(year, monthNumber, 0).getDate()
  return new Intl.DateTimeFormat('ms-MY', { day: 'numeric', month: 'short' })
    .format(new Date(year, monthNumber - 1, Math.min(day, lastDay)))
}

function normalizeCommitments(items) {
  return items.map((item) => {
    const due = Number(item.due) || Number.parseInt(item.due, 10)
    return { ...item, due: Number.isInteger(due) && due >= 1 && due <= 31 ? due : null }
  })
}

function createMonthRecord(monthlyData, month) {
  const previousMonth = Object.keys(monthlyData)
    .filter((key) => key < month)
    .sort()
    .at(-1)
  const previous = previousMonth ? monthlyData[previousMonth] : null
  return {
    budget: previous?.budget ?? 2400,
    commitments: (previous?.commitments ?? []).map((item) => ({ ...item, paid: false })),
    shopping: [],
  }
}

function loadMonthlyData(today) {
  const savedMonths = localStorage.getItem('komitmen-belanja-monthly')
  if (savedMonths) {
    const parsed = JSON.parse(savedMonths)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
  }

  const month = getMonthKey(today)
  const savedCommitments = localStorage.getItem('komitmen-belanja-commitments')
  const savedShopping = localStorage.getItem('komitmen-belanja-shopping')
  const budget = Number(localStorage.getItem('komitmen-belanja-budget')) || 2400
  return {
    [month]: {
      budget,
      commitments: savedCommitments ? normalizeCommitments(JSON.parse(savedCommitments)) : defaultCommitments,
      shopping: normalizeShopping(savedShopping ? JSON.parse(savedShopping) : defaultShopping, getMonthDefaultDate(month, today)),
    },
  }
}

function App() {
  const [tab, setTab] = useState('utama')
  const [showSheet, setShowSheet] = useState(false)
  const [sheetType, setSheetType] = useState('belanja')
  const [editingItem, setEditingItem] = useState(null)
  const [panel, setPanel] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [name, setName] = useState(() => localStorage.getItem('komitmen-belanja-name') || 'Amir')
  const [remindersEnabled, setRemindersEnabled] = useState(() => localStorage.getItem('komitmen-belanja-reminders') === 'true')
  const [backupMessage, setBackupMessage] = useState('')
  const [today, setToday] = useState(() => new Date())
  const previousMonthRef = useRef(getMonthKey())
  const [activeMonth, setActiveMonth] = useState(() => getMonthKey())
  const [monthlyData, setMonthlyData] = useState(() => loadMonthlyData(new Date()))
  const monthRecord = monthlyData[activeMonth] ?? createMonthRecord(monthlyData, activeMonth)
  const { commitments, shopping, budget } = monthRecord
  const setCommitments = (update) => setMonthlyData((months) => {
    const record = months[activeMonth] ?? createMonthRecord(months, activeMonth)
    const next = typeof update === 'function' ? update(record.commitments) : update
    return { ...months, [activeMonth]: { ...record, commitments: next } }
  })
  const setShopping = (update) => setMonthlyData((months) => {
    const record = months[activeMonth] ?? createMonthRecord(months, activeMonth)
    const next = typeof update === 'function' ? update(record.shopping) : update
    return { ...months, [activeMonth]: { ...record, shopping: next } }
  })
  const setBudget = (value) => setMonthlyData((months) => {
    const record = months[activeMonth] ?? createMonthRecord(months, activeMonth)
    return { ...months, [activeMonth]: { ...record, budget: value } }
  })

  useEffect(() => localStorage.setItem('komitmen-belanja-monthly', JSON.stringify(monthlyData)), [monthlyData])
  useEffect(() => localStorage.setItem('komitmen-belanja-name', name), [name])
  useEffect(() => localStorage.setItem('komitmen-belanja-reminders', String(remindersEnabled)), [remindersEnabled])
  useEffect(() => {
    const currentMonth = getMonthKey(today)
    if (previousMonthRef.current !== currentMonth && activeMonth === previousMonthRef.current) {
      setMonthlyData((months) => months[currentMonth]
        ? months
        : { ...months, [currentMonth]: createMonthRecord(months, currentMonth) })
      setActiveMonth(currentMonth)
    }
    previousMonthRef.current = currentMonth
  }, [activeMonth, today])

  const monthLabel = new Intl.DateTimeFormat('ms-MY', { month: 'long', year: 'numeric' })
    .format(new Date(`${activeMonth}-01T00:00:00`))
  const upcomingCommitments = useMemo(() => commitments
    .filter((item) => !item.paid && daysUntilDue(item.due, today) <= 3)
    .sort((a, b) => daysUntilDue(a.due, today) - daysUntilDue(b.due, today)),
  [commitments, today])
  const currentUpcomingCommitments = useMemo(
    () => activeMonth === getMonthKey(today) ? upcomingCommitments : [],
    [activeMonth, today, upcomingCommitments],
  )

  const spent = useMemo(
    () => commitments.filter((item) => item.paid).reduce((sum, item) => sum + item.amount, 0)
      + shopping.filter((item) => item.checked).reduce((sum, item) => sum + item.amount, 0),
    [commitments, shopping],
  )
  const totalAmount = useMemo(
    () => commitments.reduce((sum, item) => sum + item.amount, 0)
      + shopping.reduce((sum, item) => sum + item.amount, 0),
    [commitments, shopping],
  )
  const remaining = budget - spent
  const progress = Math.min((spent / budget) * 100, 100)

  useEffect(() => {
    const timer = window.setInterval(() => {
      const currentDate = new Date()
      setToday((previousDate) => currentDate.toDateString() === previousDate.toDateString() ? previousDate : currentDate)
    }, 60000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (activeMonth !== getMonthKey(today) || !remindersEnabled || !('Notification' in window) || Notification.permission !== 'granted') return
    currentUpcomingCommitments.forEach((item) => {
      const dueDate = getNextDueDate(item.due, today).toISOString().slice(0, 10)
      const reminderKey = `komitmen-belanja-reminded-${item.id}-${dueDate}`
      if (localStorage.getItem(reminderKey)) return
      new Notification('Peringatan komitmen', {
        body: `${item.name} (${ringgit(item.amount)}) perlu dibayar ${formatDueDate(item.due, today)}.`,
      })
      localStorage.setItem(reminderKey, 'true')
    })
  }, [activeMonth, remindersEnabled, today, currentUpcomingCommitments])

  function openSheet(type, item = null) {
    setSheetType(type)
    setEditingItem(item)
    setShowSheet(true)
  }

  function toggleShopping(id) {
    setShopping((items) => items.map((item) => item.id === id ? { ...item, checked: !item.checked } : item))
  }

  function toggleCommitment(id) {
    setCommitments((items) => items.map((item) => item.id === id ? { ...item, paid: !item.paid } : item))
  }

  function deleteItem(type, id) {
    if (type === 'belanja') setShopping((items) => items.filter((item) => item.id !== id))
    else setCommitments((items) => items.filter((item) => item.id !== id))
  }

  function resetData() {
    if (!window.confirm('Tetapkan semula semua data kepada contoh asal?')) return
    setMonthlyData({
      [getMonthKey(today)]: {
        commitments: defaultCommitments,
        shopping: normalizeShopping(defaultShopping, getMonthDefaultDate(getMonthKey(today), today)),
        budget: 2400,
      },
    })
    setActiveMonth(getMonthKey(today))
    setName('Amir')
  }

  function selectMonth(month) {
    if (!isValidMonth(month)) return
    if (!monthlyData[month]) {
      setMonthlyData((months) => ({ ...months, [month]: createMonthRecord(months, month) }))
    }
    setActiveMonth(month)
  }

  function openPanel(type) {
    setPanel(type)
  }

  async function toggleReminders() {
    if (remindersEnabled) {
      setRemindersEnabled(false)
      setBackupMessage('Peringatan browser dimatikan.')
      return
    }
    if (!('Notification' in window)) {
      setBackupMessage('Browser ini tidak menyokong notifikasi. Peringatan masih boleh dilihat dalam app.')
      return
    }
    const permission = Notification.permission === 'default'
      ? await Notification.requestPermission()
      : Notification.permission
    if (permission === 'granted') {
      setRemindersEnabled(true)
      setBackupMessage('Peringatan browser dihidupkan.')
    } else {
      setBackupMessage('Kebenaran notifikasi tidak diberi. Peringatan dalam app masih tersedia.')
    }
  }

  function exportBackup() {
    const backup = {
      version: 2,
      exportedAt: new Date().toISOString(),
      name,
      activeMonth,
      monthlyData,
    }
    const file = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = `dompet-rumah-sandaran-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
    setBackupMessage('Sandaran berjaya dimuat turun.')
  }

  async function importBackup(event) {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const backup = JSON.parse(await file.text())
      const validItems = (items) => Array.isArray(items) && items.every((item) =>
        item && (typeof item.name === 'string') && Number.isFinite(Number(item.amount)) && Number(item.amount) >= 0)
      if (typeof backup.name !== 'string' || ![1, 2].includes(backup.version)
        || (backup.version === 1 && (!Number.isFinite(Number(backup.budget)) || Number(backup.budget) <= 0
          || !validItems(backup.commitments) || !validItems(backup.shopping)))
        || (backup.version === 2 && (!backup.monthlyData || typeof backup.monthlyData !== 'object'
          || Array.isArray(backup.monthlyData) || Object.keys(backup.monthlyData).length === 0
          || Object.keys(backup.monthlyData).some((month) => !isValidMonth(month))
          || Object.values(backup.monthlyData).some((month) => !month
            || !Number.isFinite(Number(month.budget)) || Number(month.budget) <= 0
            || !validItems(month.commitments) || !validItems(month.shopping))))) {
        throw new Error('Format sandaran tidak sah.')
      }
      setName(backup.name)
      if (backup.version === 2) {
        const restored = Object.fromEntries(Object.entries(backup.monthlyData).map(([month, record]) => [
          month,
          {
            ...record,
            budget: Number(record.budget),
            commitments: normalizeCommitments(record.commitments),
            shopping: normalizeShopping(record.shopping, getMonthDefaultDate(month)),
          },
        ]))
        setMonthlyData(restored)
        const month = restored[backup.activeMonth] ? backup.activeMonth : Object.keys(restored).sort().at(-1)
        if (month) setActiveMonth(month)
      } else {
        const month = getMonthKey(today)
        setMonthlyData({
          [month]: {
            budget: Number(backup.budget),
            commitments: normalizeCommitments(backup.commitments),
            shopping: normalizeShopping(backup.shopping, getMonthDefaultDate(month, today)),
          },
        })
        setActiveMonth(month)
      }
      setBackupMessage('Sandaran berjaya dipulihkan.')
    } catch (error) {
      setBackupMessage(error instanceof Error ? error.message : 'Fail sandaran tidak dapat dibaca.')
    } finally {
      event.target.value = ''
    }
  }

  function addItem(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = form.get('name').trim()
    const amount = Number(form.get('amount'))
    if (!name || !amount) return

    if (sheetType === 'belanja') {
      const updatedItem = {
        id: editingItem?.id ?? Date.now(),
        name,
        amount,
        category: form.get('category') || 'Lain-lain',
        date: form.get('date'),
        checked: editingItem?.checked ?? false,
      }
      const targetMonth = updatedItem.date.slice(0, 7)
      setMonthlyData((months) => {
        const withoutEditedItem = editingItem
          ? Object.fromEntries(Object.entries(months).map(([month, record]) => [
            month,
            { ...record, shopping: record.shopping.filter((item) => item.id !== editingItem.id) },
          ]))
          : months
        const target = withoutEditedItem[targetMonth] ?? createMonthRecord(withoutEditedItem, targetMonth)
        return {
          ...withoutEditedItem,
          [targetMonth]: { ...target, shopping: [...target.shopping, updatedItem] },
        }
      })
      if (targetMonth !== activeMonth) setActiveMonth(targetMonth)
    } else {
      const updatedItem = {
        id: editingItem?.id ?? Date.now(),
        name,
        amount,
        due: Number(form.get('due')) || null,
        paid: editingItem?.paid ?? false,
        icon: editingItem?.icon ?? 'zap',
        color: editingItem?.color ?? '#7256f7',
      }
      setCommitments((items) => editingItem
        ? items.map((item) => item.id === editingItem.id ? updatedItem : item)
        : [...items, updatedItem])
    }
    setShowSheet(false)
    setEditingItem(null)
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark"><span>k</span></div>
          <div>
            <p className="eyebrow">Selamat pagi,</p>
            <h1>{name}</h1>
          </div>
        </div>
        <div className="header-actions">
          <button className="icon-button" aria-label="Cari" onClick={() => openPanel('cari')}><Search size={20} /></button>
          <button className="icon-button notification" aria-label="Pemberitahuan" onClick={() => openPanel('pemberitahuan')}><Bell size={20} /><i /></button>
          <button className="avatar" aria-label="Profil" onClick={() => openPanel('profil')}><CircleUserRound size={23} /></button>
        </div>
      </header>

      <div className="content">
        <label className="month-selector">Bulan rekod
          <input type="month" value={activeMonth} onChange={(event) => selectMonth(event.target.value)} />
        </label>
        {tab === 'utama' && (
        <>
        <section className="budget-card">
          <div className="budget-head">
            <div>
              <p>Baki bajet bulan ini</p>
              <h2>{ringgit(remaining)}</h2>
            </div>
            <button className="detail-button" onClick={() => setTab('belanja')}>Butiran <ChevronRight size={16} /></button>
          </div>
          <div className="budget-track"><div style={{ width: `${progress}%` }} /></div>
          <div className="budget-meta">
            <span><b>{ringgit(spent)}</b> digunakan</span>
            <span>Bajet {ringgit(budget)}</span>
          </div>
          <div className="budget-total">
            <span>Jumlah keseluruhan belanja + komitmen</span>
            <strong>{ringgit(totalAmount)}</strong>
          </div>
        </section>

        <section className="section">
          <div className="section-heading">
            <div>
              <p className="section-kicker">{monthLabel}</p>
              <h3>Komitmen</h3>
            </div>
            <button className="text-button" onClick={() => openSheet('komitmen')}>Tambah <Plus size={16} /></button>
          </div>
          <div className="commitment-grid">
            {commitments.map((item) => (
              <article className={`commitment-card ${item.paid ? 'paid' : ''}`} key={item.id}>
                <div className="commitment-icon" style={{ background: `${item.color}18`, color: item.color }}>
                  {item.icon === 'house' ? <House size={21} /> : item.icon === 'wifi' ? <LayoutGrid size={21} /> : <CreditCard size={21} />}
                </div>
                <div className="commitment-info">
                  <h4>{item.name}</h4>
                  <p><CalendarDays size={14} /> {formatMonthDueDate(item.due, activeMonth)}</p>
                </div>
                <div className="commitment-end">
                  <strong>{ringgit(item.amount)}</strong>
                  <button
                    className={item.paid ? 'status paid-status' : 'status'}
                    onClick={() => toggleCommitment(item.id)}
                  >
                    {item.paid ? 'Sudah bayar' : 'Belum bayar'}
                  </button>
                </div>
                <button className="edit-button" aria-label={`Edit ${item.name}`} onClick={() => openSheet('komitmen', item)}>
                  <Pencil size={15} />
                </button>
              </article>
            ))}
          </div>
        </section>

        <section className="section shopping-section">
          <div className="section-heading">
            <div>
              <p className="section-kicker">{monthLabel}</p>
              <h3>Senarai belanja</h3>
            </div>
            <button className="text-button" onClick={() => openSheet('belanja')}>Tambah <Plus size={16} /></button>
          </div>
          <div className="shopping-card">
            {shopping.map((item) => (
              <div className={`shopping-row ${item.checked ? 'checked' : ''}`} key={item.id}>
                <button className="shopping-toggle" aria-label={`${item.checked ? 'Tandakan belum selesai' : 'Tandakan selesai'}: ${item.name}`} onClick={() => toggleShopping(item.id)}>
                  <span className="check"><span /></span>
                  <span className="shopping-main">
                    <strong>{item.name}</strong>
                    <small>{item.category} · {formatShoppingDate(item.date)}</small>
                  </span>
                  <b>{ringgit(item.amount)}</b>
                </button>
                <button className="edit-button" aria-label={`Edit ${item.name}`} onClick={() => openSheet('belanja', item)}>
                  <Pencil size={15} />
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="tip-card">
          <div className="tip-icon"><Target size={21} /></div>
          <div>
            <h3>Tip untuk minggu ini</h3>
            <p>Kurangkan belanja luar dan simpan perbezaannya dalam tabung.</p>
          </div>
          <ChevronRight size={18} />
        </section>
        </>
        )}

        {tab === 'komitmen' && (
          <section className="section standalone-page">
            <div className="page-heading">
              <div><p className="section-kicker">{monthLabel}</p><h2>Komitmen saya</h2></div>
              <button className="text-button" onClick={() => openSheet('komitmen')}>Tambah <Plus size={16} /></button>
            </div>
            <div className="commitment-grid">
              {commitments.map((item) => (
                <article className={`commitment-card ${item.paid ? 'paid' : ''}`} key={item.id}>
                  <div className="commitment-icon" style={{ background: `${item.color}18`, color: item.color }}>
                    {item.icon === 'house' ? <House size={21} /> : item.icon === 'wifi' ? <LayoutGrid size={21} /> : <CreditCard size={21} />}
                  </div>
                  <div className="commitment-info"><h4>{item.name}</h4><p><CalendarDays size={14} /> {formatMonthDueDate(item.due, activeMonth)}</p></div>
                  <div className="commitment-end">
                    <strong>{ringgit(item.amount)}</strong>
                    <button className={item.paid ? 'status paid-status' : 'status'} onClick={() => toggleCommitment(item.id)}>
                      {item.paid ? 'Sudah bayar' : 'Belum bayar'}
                    </button>
                  </div>
                  <div className="item-actions">
                    <button className="edit-button" aria-label={`Edit ${item.name}`} onClick={() => openSheet('komitmen', item)}><Pencil size={15} /></button>
                    <button className="delete-button" aria-label={`Padam ${item.name}`} onClick={() => deleteItem('komitmen', item.id)}><Trash2 size={15} /></button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {tab === 'belanja' && (
          <section className="section standalone-page">
            <div className="page-heading">
              <div><p className="section-kicker">{monthLabel}</p><h2>Senarai belanja</h2></div>
              <button className="text-button" onClick={() => openSheet('belanja')}>Tambah <Plus size={16} /></button>
            </div>
            <div className="shopping-card">
              {shopping.map((item) => (
                <div className={`shopping-row ${item.checked ? 'checked' : ''}`} key={item.id}>
                  <button className="shopping-toggle" onClick={() => toggleShopping(item.id)}>
                    <span className="check"><span /></span>
                    <span className="shopping-main"><strong>{item.name}</strong><small>{item.category} · {formatShoppingDate(item.date)}</small></span>
                    <b>{ringgit(item.amount)}</b>
                  </button>
                  <div className="item-actions">
                    <button className="edit-button" aria-label={`Edit ${item.name}`} onClick={() => openSheet('belanja', item)}><Pencil size={15} /></button>
                    <button className="delete-button" aria-label={`Padam ${item.name}`} onClick={() => deleteItem('belanja', item.id)}><Trash2 size={15} /></button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === 'tetapan' && (
          <section className="settings-page">
            <div className="page-heading"><div><p className="section-kicker">Profil & wang</p><h2>Tetapan</h2></div></div>
            <div className="settings-card">
          <label htmlFor="nama-pengguna">Nama pengguna
            <input id="nama-pengguna" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" placeholder="Masukkan nama" />
              </label>
              <label>Bajet bulanan (RM)
                <input type="number" min="1" step="0.01" value={budget} onChange={(event) => setBudget(Number(event.target.value) || 0)} />
              </label>
              <div className="settings-feature">
                <div><strong>Peringatan bil</strong><small>Ingatkan 3 hari sebelum tarikh bayaran</small></div>
                <button className={`toggle-button ${remindersEnabled ? 'enabled' : ''}`} onClick={toggleReminders}>
                  {remindersEnabled ? 'Hidup' : 'Hidupkan'}
                </button>
              </div>
              <p className="settings-hint">Peringatan dalam app sentiasa tersedia. Notifikasi browser memerlukan kebenaran dan berfungsi ketika app dibuka.</p>
              <div className="backup-actions">
                <button className="backup-button" onClick={exportBackup}>Muat turun sandaran</button>
                <label className="backup-button import-button">Pulihkan sandaran
                  <input type="file" accept="application/json,.json" onChange={importBackup} />
                </label>
              </div>
              {backupMessage && <p className="settings-message" role="status">{backupMessage}</p>}
              <button className="reset-button" onClick={resetData}>Tetapkan semula data</button>
            </div>
          </section>
        )}
      </div>

      <nav className="bottom-nav" aria-label="Navigasi utama">
        <button className={tab === 'utama' ? 'active' : ''} onClick={() => setTab('utama')}><House size={21} /><span>Utama</span></button>
        <button className={tab === 'komitmen' ? 'active' : ''} onClick={() => setTab('komitmen')}><CreditCard size={21} /><span>Komitmen</span></button>
        <button className="nav-add" aria-label="Tambah item" onClick={() => openSheet('belanja')}><Plus size={24} /></button>
        <button className={tab === 'belanja' ? 'active' : ''} onClick={() => setTab('belanja')}><ShoppingBasket size={21} /><span>Belanja</span></button>
        <button className={tab === 'tetapan' ? 'active' : ''} onClick={() => setTab('tetapan')}><Settings size={21} /><span>Tetapan</span></button>
      </nav>

      {panel && (
        <div className="sheet-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setPanel(null)}>
          <section className="bottom-sheet utility-sheet">
            <div className="sheet-header">
              <div>
                <p>{panel === 'cari' ? 'Tapis senarai' : panel === 'profil' ? 'Profil pengguna' : 'Aktiviti baharu'}</p>
                <h3>{panel === 'cari' ? 'Cari' : panel === 'profil' ? name : 'Pemberitahuan'}</h3>
              </div>
              <button type="button" className="icon-button" onClick={() => setPanel(null)} aria-label="Tutup"><X size={20} /></button>
            </div>
            {panel === 'cari' && (
              <>
                <label>Nama atau kategori
                  <input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Cari barang atau komitmen" />
                </label>
                <div className="search-results">
                  {[...commitments.map((item) => ({ ...item, kind: 'Komitmen' })),
                    ...shopping.map((item) => ({ ...item, kind: item.category }))]
                    .filter((item) => item.name.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map((item) => (
                      <button key={`${item.kind}-${item.id}`} onClick={() => { setPanel(null); setTab(item.kind === 'Komitmen' ? 'komitmen' : 'belanja') }}>
                        <span><strong>{item.name}</strong><small>{item.kind}</small></span>
                        <b>{ringgit(item.amount)}</b>
                      </button>
                    ))}
                  {searchQuery && ![...commitments, ...shopping].some((item) => item.name.toLowerCase().includes(searchQuery.toLowerCase())) &&
                    <p className="empty-state">Tiada hasil ditemui.</p>}
                </div>
              </>
            )}
            {panel === 'pemberitahuan' && (
              <div className="notification-list">
                {currentUpcomingCommitments.map((item) => (
                  <button key={item.id} onClick={() => { setPanel(null); setTab('komitmen') }}>
                    <span className="notification-dot" />
                    <span><strong>{item.name}</strong><small>{daysUntilDue(item.due, today) === 0 ? 'Perlu dibayar hari ini' : `Perlu dibayar ${formatDueDate(item.due, today)}`} · {ringgit(item.amount)}</small></span>
                  </button>
                ))}
                {currentUpcomingCommitments.length === 0 && <p className="empty-state">Tiada komitmen yang perlu dibayar dalam 3 hari ini.</p>}
              </div>
            )}
            {panel === 'profil' && (
              <div className="profile-card">
                <div className="profile-avatar"><UserRound size={28} /></div>
                <strong>{name}</strong>
                <p>Bajet bulanan: {ringgit(budget)}</p>
                <button className="submit-button" onClick={() => { setPanel(null); setTab('tetapan') }}>Buka tetapan</button>
              </div>
            )}
          </section>
        </div>
      )}

      {showSheet && (
        <div className="sheet-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setShowSheet(false)}>
          <form className="bottom-sheet" onSubmit={addItem}>
            <div className="sheet-header">
              <div>
                <p>{editingItem ? 'Ubah maklumat' : sheetType === 'belanja' ? 'Senarai baru' : 'Komitmen baru'}</p>
                <h3>{editingItem ? 'Edit' : 'Tambah'} {sheetType}</h3>
              </div>
              <button type="button" className="icon-button" onClick={() => setShowSheet(false)} aria-label="Tutup"><X size={20} /></button>
            </div>
            <label>Nama
              <input name="name" defaultValue={editingItem?.name ?? ''} placeholder={sheetType === 'belanja' ? 'Contoh: Telur 10 biji' : 'Contoh: Bil air'} required />
            </label>
            <label>Jumlah (RM)
              <input name="amount" type="number" min="0.01" step="0.01" defaultValue={editingItem?.amount ?? ''} placeholder="0" required />
            </label>
            {sheetType === 'belanja' ? (
              <>
                <label>Tarikh belanja
                  <input name="date" type="date" defaultValue={editingItem?.date ?? getMonthDefaultDate(activeMonth, today)} required />
                </label>
                <label>Kategori
                  <select name="category" defaultValue={editingItem?.category ?? 'Makanan'}>
                    <option>Makanan</option><option>Keperluan</option><option>Sarapan</option><option>Lain-lain</option>
                  </select>
                </label>
              </>
            ) : (
              <label>Tarikh
                <input name="due" type="number" min="1" max="31" defaultValue={editingItem?.due ?? ''} placeholder="Hari dalam bulan (1–31)" required />
              </label>
            )}
            <button className="submit-button" type="submit">{editingItem ? 'Simpan perubahan' : 'Simpan'}</button>
          </form>
        </div>
      )}
    </main>
  )
}

export default App
