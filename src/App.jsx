import { useEffect, useMemo, useState } from 'react'

const money = (n) => `₹${Number(n || 0).toFixed(2)}`
const dateText = (d) => d ? new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—'
const localDayKey = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return String(year) + '-' + month + '-' + day
}

async function api(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  })
  if (!response.ok) {
    let message = `${response.status} ${response.statusText}`
    try { const data = await response.json(); message = data.message || data.error || message } catch { /* response may be plain text */ }
    throw new Error(message)
  }
  if (response.status === 204) return null
  return response.json()
}

function App() {
  const [user, setUser] = useState(null)
  const [page, setPage] = useState('Dashboard')
  const [selectedCategoryId, setSelectedCategoryId] = useState(null)
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [sales, setSales] = useState([])
  const [todayKey, setTodayKey] = useState(() => localDayKey(new Date()))
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [login, setLogin] = useState({ username: '', password: '' })
  const [loginError, setLoginError] = useState('')
  const [productSearch, setProductSearch] = useState('')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(null)
  const [qty, setQty] = useState(1)
  const [cart, setCart] = useState([])
  const [busy, setBusy] = useState(false)
  const [receipt, setReceipt] = useState(null)
  const [showAdd, setShowAdd] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [selectedImage, setSelectedImage] = useState(null)
  const [restockProduct, setRestockProduct] = useState(null)
  const [restockAmount, setRestockAmount] = useState('')
  const [form, setForm] = useState({ name:'', packSize:'', description:'', price:'', costPrice:'', quantity:'', categoryId:'', offerBuyQuantity:'', offerFreeQuantity:'' })

  const refresh = async () => {
    setError('')
    try {
      const [p, c, s] = await Promise.all([api('/products'), api('/categories'), api('/sales')])
      setProducts(p); setCategories(c); setSales(s)
      setSelectedCategoryId((current) => current ?? c[0]?.id ?? null)
    } catch (e) { setError(e.message) }
  }

  useEffect(() => {
    api('/auth/me').then((me) => {
      if (me?.username) { setUser(me); return refresh() }
      setUser(null)
    })
      .catch(() => setUser(null)).finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    const refreshDay = () => setTodayKey(localDayKey(new Date()))
    const timer = window.setInterval(refreshDay, 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const filteredProducts = useMemo(() => products.filter((p) =>
    `${p.name} ${p.packSize || ''} ${p.category?.name || ''}`.toLowerCase().includes(productSearch.toLowerCase())), [products, productSearch])
  const selectedCategory = categories.find((category) => String(category.id) === String(selectedCategoryId))
  const selectedCategoryProducts = selectedCategoryId == null ? [] : products.filter((product) => String(product.category?.id) === String(selectedCategoryId))
  const matches = useMemo(() => query.trim().length < 1 ? [] : products.filter((p) =>
    `${p.name} ${p.packSize || ''} ${p.category?.name || ''}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 8), [products, query])
  const unitsOnHand = products.reduce((sum, p) => sum + Number(p.quantity || 0), 0)
  const stockValue = products.reduce((sum, p) => sum + Number(p.costPrice || 0) * Number(p.quantity || 0), 0)
  const revenue = sales.reduce((sum, s) => sum + Number(s.total || 0), 0)
  const todaySales = sales.filter((sale) => {
    const date = new Date(sale.createdAt)
    return !Number.isNaN(date.getTime()) && localDayKey(date) === todayKey
  })
  const todayRevenue = todaySales.reduce((sum, sale) => sum + Number(sale.total || 0), 0)
  const todayProfit = todaySales.reduce((sum, sale) => sum + Number(sale.totalProfit || 0), 0)
  const lowStock = products.filter((p) => Number(p.quantity || 0) <= 5)

  async function signIn(e) {
    e.preventDefault(); setLoginError('')
    try { const me = await api('/auth/login', { method:'POST', body:JSON.stringify(login) }); setUser(me); await refresh() }
    catch (e) { setLoginError(e.message || 'Could not sign in. Check your details and try again.') }
  }
  async function signOut() { try { await api('/auth/logout', { method:'POST' }) } finally { setUser(null); setCart([]) } }
  function addToCart() {
    if (!selected) return
    const amount = Math.max(1, Number(qty) || 1)
    setCart((old) => {
      const existing = old.find((item) => item.id === selected.id)
      if (existing) return old.map((item) => item.id === selected.id ? { ...item, quantity:item.quantity + amount } : item)
      return [...old, { ...selected, quantity:amount }]
    })
    setSelected(null); setQuery(''); setQty(1)
  }
  async function checkout() {
    setBusy(true); setError('')
    try {
      const sale = await api('/sales', { method:'POST', body:JSON.stringify({ items:cart.map((item) => ({ productId:item.id, quantity:item.quantity })) }) })
      setReceipt(sale); setCart([]); await refresh()
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  function editProduct(product) {
    setSelectedImage(null)
    setEditingProduct(product)
    setForm({ name:product.name || '', packSize:product.packSize || '', description:product.description || '', price:product.price ?? '', costPrice:product.costPrice ?? '', quantity:product.quantity ?? '', categoryId:product.category?.id ?? '', offerBuyQuantity:product.offerBuyQuantity || '', offerFreeQuantity:product.offerFreeQuantity || '' })
    setShowAdd(true)
  }
  async function saveRestock(e) {
    e.preventDefault()
    const amount = Number(restockAmount)
    if (!Number.isInteger(amount) || amount < 1 || !restockProduct) return
    setBusy(true); setError('')
    const p = restockProduct
    const body = { name:p.name, packSize:p.packSize, description:p.description, price:Number(p.price), costPrice:Number(p.costPrice), quantity:Number(p.quantity || 0) + amount, offerBuyQuantity:Number(p.offerBuyQuantity || 0), offerFreeQuantity:Number(p.offerFreeQuantity || 0), category:p.category ? { id:Number(p.category.id) } : null }
    try { await api(`/products/${p.id}`, { method:'PUT', body:JSON.stringify(body) }); setRestockProduct(null); setRestockAmount(''); await refresh() }
    catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  async function removeProduct(product) {
    if (!window.confirm(`Delete ${product.name}${product.packSize ? ` (${product.packSize})` : ''} from inventory?`)) return
    setBusy(true); setError('')
    try { await api(`/products/${product.id}`, { method:'DELETE' }); await refresh() }
    catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  async function saveProduct(e) {
    e.preventDefault(); setBusy(true); setError('')
    const body = { name:form.name, packSize:form.packSize, description:form.description, price:Number(form.price), costPrice:Number(form.costPrice), quantity:Number(form.quantity), offerBuyQuantity:Number(form.offerBuyQuantity || 0), offerFreeQuantity:Number(form.offerFreeQuantity || 0), category:form.categoryId ? { id:Number(form.categoryId) } : null }
    try {
      const saved = await api(editingProduct ? `/products/${editingProduct.id}` : '/products', { method:editingProduct ? 'PUT' : 'POST', body:JSON.stringify(body) })
      if (selectedImage) {
        const upload = new FormData()
        upload.append('file', selectedImage)
        const response = await fetch(`/api/products/${saved.id}/image`, { method:'PUT', credentials:'include', body:upload })
        if (!response.ok) {
          let message = `${response.status} ${response.statusText}`
          try { const data = await response.json(); message = data.message || message } catch { /* response may be plain text */ }
          throw new Error(message)
        }
      }
      setShowAdd(false); setEditingProduct(null); setSelectedImage(null); setForm({ name:'', packSize:'', description:'', price:'', costPrice:'', quantity:'', categoryId:'', offerBuyQuantity:'', offerFreeQuantity:'' }); await refresh()
    }
    catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  if (loading) return <div className="loading">Loading Store Management…</div>
  if (!user) return <main className="login-page"><form className="login-card" onSubmit={signIn}><div className="brand-mark">SM</div><p className="eyebrow">STORE MANAGEMENT</p><h1>Welcome back</h1><p className="muted">Sign in to manage stock and checkout.</p>{loginError && <div className="alert">{loginError}</div>}<label>Username<input autoComplete="username" value={login.username} onChange={e=>setLogin({...login,username:e.target.value})} required /></label><label>Password<input type="password" autoComplete="current-password" value={login.password} onChange={e=>setLogin({...login,password:e.target.value})} required /></label><button className="primary full">Sign in</button></form></main>

  const nav = ['Dashboard','Products','Categories','Checkout','Invoices']
  return <div className="app-shell">
    <aside className="sidebar"><div className="brand"><div className="brand-mark">SM</div><strong>Store<br/>Management</strong></div><nav>{nav.map((item)=><button key={item} className={page===item?'nav-item active':'nav-item'} onClick={()=>setPage(item)}>{item}</button>)}</nav><div className="side-user"><span className="avatar">{(user.username||'U').slice(0,1).toUpperCase()}</span><div><b>{user.username || 'Cashier'}</b><small>Cashier</small></div><button className="icon-button" title="Sign out" onClick={signOut}>↪</button></div></aside>
    <main className="main"><header className="topbar"><div><p className="eyebrow">STORE MANAGEMENT</p><h1>{page}</h1></div>{page==='Products'&&<button className="primary" onClick={()=>{setEditingProduct(null);setForm({ name:'', packSize:'', description:'', price:'', costPrice:'', quantity:'', categoryId:'', offerBuyQuantity:'', offerFreeQuantity:'' });setShowAdd(true)}}>Add product +</button>}{page==='Checkout'&&<button className="primary" onClick={()=>{setReceipt(null);setCart([])}}>New sale +</button>}</header>
      <section className="content">{error&&<div className="alert">{error}<button onClick={()=>setError('')}>×</button></div>}
      {page==='Dashboard'&&<><div className="welcome"><div><h2>Good day, {user.username || 'Cashier'}</h2><p className="muted">Here is what is happening in your store.</p></div><button className="secondary" onClick={refresh}>Refresh data</button></div><section className="dashboard-section"><div className="dashboard-section-title"><div><h2>Inventory overview</h2><p className="muted">Current products, quantities and buying cost.</p></div></div><div className="stats dashboard-stats"><Stat label="Product types" value={products.length}/><Stat label="Units on hand" value={unitsOnHand.toLocaleString('en-IN')}/><Stat label="Stock cost value" value={money(stockValue)}/></div></section><section className="dashboard-section"><div className="dashboard-section-title"><div><h2>Today</h2><p className="muted">Sales and profit from invoices dated today.</p></div></div><div className="stats dashboard-stats"><Stat label="Invoices today" value={todaySales.length}/><Stat label="Today's sales" value={money(todayRevenue)}/><Stat label="Today's profit" value={money(todayProfit)}/></div></section><div className="grid-two"><Panel title="Low stock"><DataTable headers={['Product','Pack size','Units left']} rows={lowStock.slice(0,7).map(p=>[p.name,p.packSize||'—',p.quantity])} empty="No products need restocking right now."/></Panel><Panel title="Recent invoices"><p className="muted all-time-summary">All time: {sales.length} invoices · {money(revenue)} total sales.</p><DataTable headers={['Invoice','Cashier','Date','Sale total','Profit']} rows={sales.slice(-6).reverse().map(s=>[`#${s.id}`,s.cashierUsername,dateText(s.createdAt),money(s.total),money(s.totalProfit)])} empty="Completed sales will appear here."/></Panel></div></>}
      {page==='Products'&&<Panel title="Inventory"><div className="toolbar"><input className="search" placeholder="Search products, pack size, category…" value={productSearch} onChange={e=>setProductSearch(e.target.value)}/><span className="muted">{filteredProducts.length} products</span></div><div className="table-scroll"><table><thead><tr><th>Product</th><th>Pack size</th><th>Category</th><th>Cost</th><th>Price</th><th>Stock</th><th>Offer</th><th>Actions</th></tr></thead><tbody>{filteredProducts.map(p=><tr key={p.id}><td><div className="product-cell"><ProductImage product={p}/><b>{p.name}</b></div></td><td>{p.packSize||'—'}</td><td>{p.category?.name||'—'}</td><td>{money(p.costPrice)}</td><td>{money(p.price)}</td><td><span className={Number(p.quantity)<=5?'badge warning':'badge'}>{p.quantity}</span></td><td>{p.offerBuyQuantity>0?`${p.offerBuyQuantity}+${p.offerFreeQuantity||0}`:'—'}</td><td><div className="inventory-actions"><button className="secondary" disabled={busy} onClick={()=>{setRestockProduct(p);setRestockAmount('')}}>Add stock</button><button className="secondary" disabled={busy} onClick={()=>editProduct(p)}>Edit</button><button className="delete-action" disabled={busy} onClick={()=>removeProduct(p)}>Delete</button></div></td></tr>)}</tbody></table>{filteredProducts.length===0&&<p className="empty">No matching products.</p>}</div></Panel>}
      {page==='Categories'&&<Panel title="Product categories"><p className="muted category-hint">Choose a category to view its products.</p><div className="category-grid">{categories.map(c=><button type="button" className={`category-card${String(selectedCategoryId)===String(c.id)?' selected':''}`} key={c.id} aria-pressed={String(selectedCategoryId)===String(c.id)} onClick={()=>{setSelectedCategoryId(c.id);window.setTimeout(()=>document.getElementById('category-products')?.scrollIntoView({behavior:'smooth',block:'nearest'}),0)}}><span className="category-icon" aria-hidden="true">{categoryIcon(c.name)}</span><h3>{c.name}</h3><p className="muted">{c.description||'Store products'}</p><span className="badge">{products.filter(p=>String(p.category?.id)===String(c.id)).length} products</span></button>)}</div>{categories.length===0&&<p className="empty">No categories found.</p>}{selectedCategory&&<div className="category-products" id="category-products"><div className="category-products-head"><div><h3>{selectedCategory.name} products</h3><p className="muted">Products in this category.</p></div><span className="badge">{selectedCategoryProducts.length} products</span></div>{selectedCategoryProducts.length>0?<div className="table-scroll"><table><thead><tr><th>Product</th><th>Pack size</th><th>Price</th><th>Stock</th></tr></thead><tbody>{selectedCategoryProducts.map(p=><tr key={p.id}><td><div className="product-cell"><ProductImage product={p}/><b>{p.name}</b></div></td><td>{p.packSize||'—'}</td><td>{money(p.price)}</td><td><span className={Number(p.quantity)<=5?'badge warning':'badge'}>{p.quantity}</span></td></tr>)}</tbody></table></div>:<p className="empty">No products in this category.</p>}</div>}</Panel>}
      {page==='Checkout'&&<><p className="muted intro">Search for a product, choose a match, and add the quantity to the invoice.</p><div className="checkout-layout"><Panel title="Items"><div className="checkout-controls"><div className="autocomplete"><label htmlFor="product-search">Find product</label><input id="product-search" className="search" autoComplete="off" placeholder="Type a product name or pack size…" value={query} onChange={e=>{setQuery(e.target.value);setSelected(null)}} onKeyDown={e=>{if(e.key==='Enter'&&matches[0]){e.preventDefault();setSelected(matches[0]);setQuery(`${matches[0].name}${matches[0].packSize?` · ${matches[0].packSize}`:''}`)}}}/>{query&&matches.length>0&&!selected&&<div className="suggestions">{matches.map(p=><button type="button" key={p.id} onClick={()=>{setSelected(p);setQuery(`${p.name}${p.packSize?` · ${p.packSize}`:''}`)}}><span><b>{p.name}</b><small>{p.packSize||'No pack size'} · {p.category?.name||'Uncategorized'}</small></span><span className="suggest-price">{money(p.price)}<small>Stock {p.quantity}</small></span></button>)}</div>}{query&&matches.length===0&&!selected&&<div className="no-match">No products match “{query}”.</div>}</div><div className="qty-box"><label htmlFor="qty">Qty</label><input id="qty" type="number" min="1" value={qty} onChange={e=>setQty(e.target.value)}/></div><button className="secondary add-button" onClick={addToCart} disabled={!selected}>Add item</button></div>{cart.length===0?<div className="checkout-empty"><span className="checkout-empty-icon">＋</span><b>Your sale is empty</b><span>Search by product name or pack size, then choose a result to add it here.</span></div>:<div className="table-scroll"><table><thead><tr><th>Item</th><th>Qty</th><th>Unit price</th><th>Subtotal</th><th></th></tr></thead><tbody>{cart.map(item=><tr key={item.id}><td><b>{item.name}</b><small className="table-sub">{item.packSize}</small></td><td><input className="inline-qty" type="number" min="1" value={item.quantity} onChange={e=>setCart(cart.map(x=>x.id===item.id?{...x,quantity:Math.max(1,Number(e.target.value)||1)}:x))}/></td><td>{money(item.price)}</td><td>{money(item.price*item.quantity)}</td><td><button className="remove" onClick={()=>setCart(cart.filter(x=>x.id!==item.id))}>Remove</button></td></tr>)}</tbody></table></div>}</Panel><Panel title="Invoice summary"><p className="muted">Cashier: {user.username}</p><hr/><div className="summary-row"><span>Units</span><b>{cart.reduce((n,i)=>n+i.quantity,0)}</b></div><div className="summary-total"><span>To pay</span><b>{money(cart.reduce((n,i)=>n+Number(i.price||0)*i.quantity,0))}</b></div><button className="primary full" disabled={!cart.length||busy} onClick={checkout}>{busy?'Completing…':'Complete sale & invoice'}</button><small className="muted">Free offer units are calculated automatically.</small></Panel></div></>}
      {page==='Invoices'&&<Panel title="Sales invoices"><div className="table-scroll"><table><thead><tr><th>Invoice</th><th>Cashier</th><th>Date</th><th>Units</th><th>Total</th><th>Profit</th><th>Receipt</th></tr></thead><tbody>{[...sales].reverse().map(s=><tr key={s.id}><td><b>#{s.id}</b></td><td>{s.cashierUsername}</td><td>{dateText(s.createdAt)}</td><td>{(s.items||[]).reduce((n,i)=>n+Number(i.quantity||0),0)}</td><td>{money(s.total)}</td><td>{money(s.totalProfit)}</td><td><button className="secondary print-action" onClick={()=>setReceipt(s)}>View / print</button></td></tr>)}</tbody></table>{sales.length===0&&<p className="empty">No invoices yet.</p>}</div></Panel>}
      </section>
    </main>
    {showAdd&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget){setShowAdd(false);setEditingProduct(null);setSelectedImage(null)}}}><form className="modal" onSubmit={saveProduct}><div className="modal-head"><div><p className="eyebrow">INVENTORY</p><h2>{editingProduct?'Edit product':'Add product'}</h2></div><button type="button" className="icon-button" onClick={()=>{setShowAdd(false);setEditingProduct(null);setSelectedImage(null)}}>×</button></div><div className="form-grid"><label>Product name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Pack size<input placeholder="e.g. 100 g, 180 ml" value={form.packSize} onChange={e=>setForm({...form,packSize:e.target.value})}/></label><label>Category<select value={form.categoryId} onChange={e=>setForm({...form,categoryId:e.target.value})}><option value="">Select category</option>{categories.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></label><label>Stock quantity<input required type="number" min="0" value={form.quantity} onChange={e=>setForm({...form,quantity:e.target.value})}/></label><label>Buying cost (₹)<input required type="number" step="0.01" min="0" value={form.costPrice} onChange={e=>setForm({...form,costPrice:e.target.value})}/></label><label>Selling price (₹)<input required type="number" step="0.01" min="0" value={form.price} onChange={e=>setForm({...form,price:e.target.value})}/></label><label>Offer buy quantity<input type="number" min="0" value={form.offerBuyQuantity} onChange={e=>setForm({...form,offerBuyQuantity:e.target.value})}/></label><label>Offer free quantity<input type="number" min="0" value={form.offerFreeQuantity} onChange={e=>setForm({...form,offerFreeQuantity:e.target.value})}/></label><label className="span-two">Description<input value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label><label className="span-two image-upload">Product photo (JPG, PNG, or WebP; up to 5 MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setSelectedImage(e.target.files?.[0] || null)}/>{selectedImage&&<small>{selectedImage.name}</small>}{!selectedImage&&editingProduct&&<small>Choose a photo to replace the current image.</small>}</label></div><button className="primary full" disabled={busy}>{busy?'Saving…':editingProduct?'Save changes':'Save product'}</button></form></div>}
    {restockProduct&&<div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setRestockProduct(null)}><form className="modal restock-modal" onSubmit={saveRestock}><div className="modal-head"><div><p className="eyebrow">INVENTORY</p><h2>Add received stock</h2></div><button type="button" className="icon-button" onClick={()=>setRestockProduct(null)}>×</button></div><p className="muted"><b>{restockProduct.name}</b>{restockProduct.packSize?` · ${restockProduct.packSize}`:''}<br/>Current stock: {restockProduct.quantity}</p><label className="restock-label">Units received<input autoFocus required type="number" min="1" step="1" value={restockAmount} onChange={e=>setRestockAmount(e.target.value)}/></label><p className="muted restock-preview">New stock: {Number(restockProduct.quantity||0) + (Number(restockAmount)||0)}</p><button className="primary full" disabled={busy}>{busy?'Updating…':'Add units to stock'}</button></form></div>}
    {receipt&&<div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setReceipt(null)}><div className="modal receipt"><div className="receipt-mark">✓</div><p className="eyebrow">SALE COMPLETE</p><h2>Invoice #{receipt.id}</h2><p className="muted">Date: {dateText(receipt.createdAt)} · Cashier: {receipt.cashierUsername}</p><div className="receipt-lines">{(receipt.items||[]).map((i,n)=><div key={n}><span>{i.productName} × {i.quantity}{i.freeQuantity?` (+${i.freeQuantity} free)`:''}</span><b>{money(i.lineTotal)}</b></div>)}</div><div className="summary-total"><span>Total paid</span><b>{money(receipt.total)}</b></div><div className="receipt-actions"><button className="secondary" onClick={()=>window.print()}>Print invoice</button><button className="primary" onClick={()=>setReceipt(null)}>Done</button></div></div></div>}
  </div>
}

function categoryIcon(name) {
  const value = String(name || '').toLowerCase()
  if (value.includes('personal') || value.includes('care')) return '🧴'
  if (value.includes('grocer') || value.includes('food')) return '🛒'
  if (value.includes('beverage') || value.includes('drink')) return '🥤'
  if (value.includes('snack')) return '🍿'
  if (value.includes('household') || value.includes('home')) return '🧹'
  if (value.includes('dairy') || value.includes('milk')) return '🥛'
  if (value.includes('stationery') || value.includes('book') || value.includes('office')) return '✏️'
  return '🗂️'
}

function ProductImage({ product }) {
  const [failed, setFailed] = useState(false)

  return <span className={`product-image${failed ? ' missing' : ''}`}>
    {failed
      ? <span role="img" aria-label="Product photo unavailable">📷</span>
      : <img src={`/api/products/${product.id}/image`} alt="" loading="lazy" onError={() => setFailed(true)} />}
  </span>
}

function Stat({label,value}) { return <div className="stat-card"><span>{label}</span><strong>{value}</strong></div> }
function Panel({title,children}) { return <section className="panel"><h2>{title}</h2>{children}</section> }
function DataTable({headers,rows,empty}) { return rows.length?<div className="table-scroll"><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j}>{cell}</td>)}</tr>)}</tbody></table></div>:<p className="empty">{empty}</p> }

export default App
