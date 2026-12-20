import { useEffect, useMemo, useState } from 'react'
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
  { id: 1, name: 'Sewa rumah', due: '5 Jan', amount: 850, paid: true, icon: 'house', color: '#7256f7' },
  { id: 2, name: 'Bil elektrik', due: '12 Jan', amount: 180, paid: false, icon: 'zap', color: '#ffb85c' },
  { id: 3, name: 'Internet', due: '15 Jan', amount: 119, paid: false, icon: 'wifi', color: '#52b69a' },
]

const defaultShopping = [
  { id: 1, name: 'Ayam, 2 kg', category: 'Makanan', amount: 18, checked: false },
  { id: 2, name: 'Berus gigi', category: 'Keperluan', amount: 8, checked: true },
  { id: 3, name: 'Susu & roti', category: 'Sarapan', amount: 12, checked: false },
]

function App() {
  const [tab, setTab] = useState('utama')
  const [showSheet, setShowSheet] = useState(false)
  const [sheetType, setSheetType] = useState('belanja')
  const [editingItem, setEditingItem] = useState(null)
  const [panel, setPanel] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [name, setName] = useState(() => localStorage.getItem('komitmen-belanja-name') || 'Amir')
  const [budget, setBudget] = useState(() => Number(localStorage.getItem('komitmen-belanja-budget')) || 2400)
  const [commitments, setCommitments] = useState(() => {
    const saved = localStorage.getItem('komitmen-belanja-commitments')
    return saved ? JSON.parse(saved) : defaultCommitments
  })
  const [shopping, setShopping] = useState(() => {
    const saved = localStorage.getItem('komitmen-belanja-shopping')
    return saved ? JSON.parse(saved) : defaultShopping
  })

  useEffect(() => localStorage.setItem('komitmen-belanja-commitments', JSON.stringify(commitments)), [commitments])
  useEffect(() => localStorage.setItem('komitmen-belanja-shopping', JSON.stringify(shopping)), [shopping])
  useEffect(() => localStorage.setItem('komitmen-belanja-name', name), [name])
  useEffect(() => localStorage.setItem('komitmen-belanja-budget', String(budget)), [budget])

  const spent = useMemo(
    () => commitments.filter((item) => item.paid).reduce((sum, item) => sum + item.amount, 0)
      + shopping.filter((item) => item.checked).reduce((sum, item) => sum + item.amount, 0),
    [commitments, shopping],
  )
  const remaining = budget - spent
  const progress = Math.min((spent / budget) * 100, 100)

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
    setCommitments(defaultCommitments)
    setShopping(defaultShopping)
    setBudget(2400)
    setName('Amir')
  }

  function openPanel(type) {
    setPanel(type)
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
        checked: editingItem?.checked ?? false,
      }
      setShopping((items) => editingItem
        ? items.map((item) => item.id === editingItem.id ? updatedItem : item)
        : [...items, updatedItem])
    } else {
      const updatedItem = {
        id: editingItem?.id ?? Date.now(),
        name,
        amount,
        due: form.get('due') || 'Tarikh belum ditetapkan',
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
        </section>

        <section className="section">
          <div className="section-heading">
            <div>
              <p className="section-kicker">Januari 2026</p>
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
                  <p><CalendarDays size={14} /> {item.due}</p>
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
              <p className="section-kicker">Hari ini</p>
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
                    <small>{item.category}</small>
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
              <div><p className="section-kicker">Januari 2026</p><h2>Komitmen saya</h2></div>
              <button className="text-button" onClick={() => openSheet('komitmen')}>Tambah <Plus size={16} /></button>
            </div>
            <div className="commitment-grid">
              {commitments.map((item) => (
                <article className={`commitment-card ${item.paid ? 'paid' : ''}`} key={item.id}>
                  <div className="commitment-icon" style={{ background: `${item.color}18`, color: item.color }}>
                    {item.icon === 'house' ? <House size={21} /> : item.icon === 'wifi' ? <LayoutGrid size={21} /> : <CreditCard size={21} />}
                  </div>
                  <div className="commitment-info"><h4>{item.name}</h4><p><CalendarDays size={14} /> {item.due}</p></div>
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
              <div><p className="section-kicker">Hari ini</p><h2>Senarai belanja</h2></div>
              <button className="text-button" onClick={() => openSheet('belanja')}>Tambah <Plus size={16} /></button>
            </div>
            <div className="shopping-card">
              {shopping.map((item) => (
                <div className={`shopping-row ${item.checked ? 'checked' : ''}`} key={item.id}>
                  <button className="shopping-toggle" onClick={() => toggleShopping(item.id)}>
                    <span className="check"><span /></span>
                    <span className="shopping-main"><strong>{item.name}</strong><small>{item.category}</small></span>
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
                {commitments.filter((item) => !item.paid).slice(0, 3).map((item) => (
                  <button key={item.id} onClick={() => { setPanel(null); setTab('komitmen') }}>
                    <span className="notification-dot" />
                    <span><strong>{item.name}</strong><small>Komitmen belum dijelaskan</small></span>
                  </button>
                ))}
                {commitments.every((item) => item.paid) && <p className="empty-state">Tiada pemberitahuan baharu.</p>}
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
              <label>Kategori
                <select name="category" defaultValue={editingItem?.category ?? 'Makanan'}>
                  <option>Makanan</option><option>Keperluan</option><option>Sarapan</option><option>Lain-lain</option>
                </select>
              </label>
            ) : (
              <label>Tarikh
                <input name="due" defaultValue={editingItem?.due ?? ''} placeholder="Contoh: 20 Jan" />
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
