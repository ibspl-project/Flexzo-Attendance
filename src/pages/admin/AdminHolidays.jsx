import { useState } from 'react'
import { useApp } from '../../context/AppContext'
import { CITIES } from '../../data/mockData'

const HOLIDAY_TYPES = ['National', 'State', 'Regional']

export default function AdminHolidays() {
  const { holidays, addHoliday, updateHoliday, deleteHoliday } = useApp()
  const [city, setCity] = useState('All')
  const [modal, setModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [form, setForm] = useState({ name: '', date: '', type: 'National', city: 'All', description: '' })
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  const filtered = city === 'All' ? holidays : holidays.filter(h => h.city === 'All' || h.city === city)
  const sorted = [...filtered].sort((a, b) => a.date.localeCompare(b.date))

  const national = filtered.filter(h => h.type === 'National').length
  const state = filtered.filter(h => h.type === 'State').length
  const regional = filtered.filter(h => h.type === 'Regional').length

  const openAdd = () => {
    setEditId(null)
    setForm({ name: '', date: '', type: 'National', city: 'All', description: '' })
    setModal(true)
  }
  const openEdit = (h) => {
    setEditId(h.id)
    setForm({ name: h.name, date: h.date, type: h.type, city: h.city, description: h.description || '' })
    setModal(true)
  }
  const save = () => {
    if (!form.name || !form.date) return
    if (editId) updateHoliday(editId, form)
    else addHoliday(form)
    setModal(false)
  }
  const f = (k, v) => setForm(p => ({ ...p, [k]: v }))

  const confirmDelete = (id) => setDeleteConfirm(id)
  const doDelete = () => { deleteHoliday(deleteConfirm); setDeleteConfirm(null) }

  const formatDateFull = (d) => {
    try { return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) }
    catch { return d }
  }
  const getDay = (d) => {
    try { return new Date(d + 'T00:00:00').getDate() }
    catch { return '--' }
  }
  const getMonth = (d) => {
    try { return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { month: 'short' }).toUpperCase() }
    catch { return '---' }
  }

  const typeGradient = (type) => {
    if (type === 'National') return 'linear-gradient(135deg,#3B82F6,#60A5FA)'
    if (type === 'State') return 'linear-gradient(135deg,#10B981,#34D399)'
    return 'linear-gradient(135deg,#F59E0B,#FCD34D)'
  }
  const typeBadge = (type) => type === 'National' ? 'bb' : type === 'State' ? 'bt' : 'by'
  const typeIcon = (type) => type === 'National' ? 'flag-in' : type === 'State' ? 'pin' : 'star'
  const typeEmoji = (type) => type === 'National' ? '🇮🇳' : type === 'State' ? '📍' : '🌟'

  const grouped = {}
  sorted.forEach(h => {
    try {
      const month = new Date(h.date + 'T00:00:00').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
      if (!grouped[month]) grouped[month] = []
      grouped[month].push(h)
    } catch {
      if (!grouped['Other']) grouped['Other'] = []
      grouped['Other'].push(h)
    }
  })

  return (
    <div>
      <div className="ph">
        <div>
          <div className="ptitle">Holidays</div>
          <div className="psubt">National, state & regional holiday calendar</div>
        </div>
        <button className="btn btn-p" onClick={openAdd}>+ Add Holiday</button>
      </div>

      {/* Summary */}
      <div className="hol-summary">
        <div className="hol-sum-card" style={{ borderLeft: '4px solid #6B7280' }}>
          <div className="hol-sum-n">{filtered.length}</div>
          <div className="hol-sum-l">Total Holidays</div>
        </div>
        <div className="hol-sum-card" style={{ borderLeft: '4px solid #3B82F6' }}>
          <div className="hol-sum-n" style={{ color: '#3B82F6' }}>{national}</div>
          <div className="hol-sum-l">🇮🇳 National</div>
        </div>
        <div className="hol-sum-card" style={{ borderLeft: '4px solid #10B981' }}>
          <div className="hol-sum-n" style={{ color: '#10B981' }}>{state}</div>
          <div className="hol-sum-l">📍 State</div>
        </div>
        <div className="hol-sum-card" style={{ borderLeft: '4px solid #F59E0B' }}>
          <div className="hol-sum-n" style={{ color: '#F59E0B' }}>{regional}</div>
          <div className="hol-sum-l">🌟 Regional</div>
        </div>
      </div>

      {/* Next Holiday Banner */}
      {(() => {
        const today = new Date().toISOString().split('T')[0]
        const next = sorted.find(h => h.date >= today)
        if (!next) return null
        const diff = Math.ceil((new Date(next.date + 'T00:00:00') - new Date()) / 86400000)
        const isToday = diff === 0
        return (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 16,
            padding: '14px 20px', borderRadius: 16, marginBottom: 18,
            background: isToday ? 'linear-gradient(135deg,#FEF3C7,#FDE68A)' : 'linear-gradient(135deg,#EFF6FF,#DBEAFE)',
            border: `1.5px solid ${isToday ? '#FCD34D' : '#BFDBFE'}`,
            boxShadow: isToday ? '0 4px 16px rgba(245,158,11,0.15)' : '0 4px 16px rgba(37,99,235,0.10)',
          }}>
            <div style={{ fontSize: 32 }}>{isToday ? '🎉' : '📅'}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: isToday ? '#92400E' : '#1D4ED8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 3 }}>
                {isToday ? "Today's Holiday" : 'Next Holiday'}
              </div>
              <div style={{ fontWeight: 800, fontSize: 16, color: isToday ? '#78350F' : '#1E3A5F' }}>{next.name}</div>
              <div style={{ fontSize: 12, color: isToday ? '#92400E' : '#2563EB', marginTop: 2, opacity: 0.8 }}>{formatDateFull(next.date)}</div>
            </div>
            <div style={{
              textAlign: 'center', padding: '10px 18px', borderRadius: 12,
              background: isToday ? '#FCD34D' : '#2563EB', color: isToday ? '#78350F' : '#fff',
            }}>
              <div style={{ fontSize: 22, fontWeight: 900, lineHeight: 1 }}>{isToday ? '🎊' : diff}</div>
              <div style={{ fontSize: 10, fontWeight: 700, marginTop: 2 }}>{isToday ? 'Today!' : diff === 1 ? 'tomorrow' : 'days away'}</div>
            </div>
          </div>
        )
      })()}

      {/* City Tabs */}
      <div style={{ marginBottom: 22 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#6B7280', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 10 }}>Filter by City</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {CITIES.map(c => (
            <div key={c} className={'city-tab' + (city === c ? ' on' : '')} onClick={() => setCity(c)}>
              {c === 'All' ? '🌐 All Cities' : c}
            </div>
          ))}
        </div>
      </div>

      {/* Holidays by Month */}
      {Object.keys(grouped).length === 0 ? (
        <div className="card card-p" style={{ textAlign: 'center', padding: '48px 20px' }}>
          <div style={{ fontSize: 48, marginBottom: 14 }}>🗓</div>
          <div style={{ fontWeight: 700, fontSize: 16, color: '#1F2937', marginBottom: 6 }}>No holidays found</div>
          <div style={{ fontSize: 13, color: '#6B7280' }}>Click "Add Holiday" to get started</div>
        </div>
      ) : (
        Object.entries(grouped).map(([month, hols]) => (
          <div key={month} style={{ marginBottom: 28 }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14,
            }}>
              <div style={{
                fontSize: 12, fontWeight: 800, color: '#1F2937',
                textTransform: 'uppercase', letterSpacing: '0.08em',
                whiteSpace: 'nowrap',
              }}>{month}</div>
              <div style={{ flex: 1, height: 1.5, background: 'linear-gradient(90deg,#DBEAFE,transparent)' }} />
              <div style={{
                background: '#EFF6FF', color: '#2563EB', fontSize: 11, fontWeight: 700,
                padding: '3px 10px', borderRadius: 99, border: '1px solid #BFDBFE',
                whiteSpace: 'nowrap',
              }}>
                {hols.length} holiday{hols.length !== 1 ? 's' : ''}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(310px,1fr))', gap: 12 }}>
              {hols.map(h => (
                <div key={h.id} className="hcard">
                  {/* Date badge */}
                  <div style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center',
                    justifyContent: 'center', minWidth: 56,
                    background: typeGradient(h.type),
                    borderRadius: 14, padding: '10px 14px', color: '#fff', flexShrink: 0,
                    boxShadow: '0 3px 10px rgba(0,0,0,0.15)',
                  }}>
                    <div style={{ fontSize: 24, fontWeight: 800, lineHeight: 1 }}>{getDay(h.date)}</div>
                    <div style={{ fontSize: 10, fontWeight: 700, opacity: 0.9, marginTop: 3, letterSpacing: '0.05em' }}>{getMonth(h.date)}</div>
                  </div>

                  {/* Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 15, color: '#111827', marginBottom: 3 }}>{h.name}</div>
                    <div style={{ fontSize: 12, color: '#374151', marginBottom: 6, fontWeight: 500 }}>{formatDateFull(h.date)}</div>
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                      <span className={'bdg ' + typeBadge(h.type)}>
                        {typeEmoji(h.type)} {h.type}
                      </span>
                      <span className="bdg bb" style={{ background: '#F0F9FF', color: '#0369A1', borderColor: '#BAE6FD' }}>
                        {h.city === 'All' ? '🌐 All Cities' : '📌 ' + h.city}
                      </span>
                    </div>
                    {h.description && (
                      <div style={{ fontSize: 12, color: '#6B7280', marginTop: 6 }}>{h.description}</div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="hacts" style={{ flexDirection: 'column', gap: 2 }}>
                    <button className="bip" onClick={() => openEdit(h)} title="Edit" style={{ color: '#3B82F6' }}>✏</button>
                    <button className="bip" onClick={() => confirmDelete(h.id)} title="Delete" style={{ color: '#EF4444' }}>🗑</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}

      {/* Add/Edit Modal */}
      {modal && (
        <div className="modal-bg" onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal-box" style={{ maxWidth: 500 }}>
            <div className="mh">
              <div>
                <div className="mt">{editId ? 'Edit Holiday' : 'Add New Holiday'}</div>
                <div style={{ fontSize: 12, color: '#6B7280', marginTop: 3 }}>
                  {editId ? 'Update the holiday information below' : 'Fill in details for the new holiday'}
                </div>
              </div>
              <button className="mc" onClick={() => setModal(false)}>×</button>
            </div>

            <div className="fld">
              <label>Holiday Name *</label>
              <input value={form.name} onChange={e => f('name', e.target.value)} placeholder="e.g. Pongal, Republic Day, Diwali" autoFocus />
            </div>

            <div className="fld">
              <label>Holiday Date *</label>
              <input type="date" value={form.date} onChange={e => f('date', e.target.value)} />
            </div>

            <div className="g2">
              <div className="fld">
                <label>Holiday Type</label>
                <select value={form.type} onChange={e => f('type', e.target.value)}>
                  <option value="National">🇮🇳 National</option>
                  <option value="State">📍 State</option>
                  <option value="Regional">🌟 Regional</option>
                </select>
              </div>
              <div className="fld">
                <label>City / Scope</label>
                <select value={form.city} onChange={e => f('city', e.target.value)}>
                  <option value="All">🌐 All Cities</option>
                  {['Chennai','Bangalore','Mumbai','Hyderabad','Delhi','Kolkata'].map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="fld">
              <label>Description (Optional)</label>
              <textarea value={form.description} onChange={e => f('description', e.target.value)} placeholder="Brief description of this holiday…" rows={2} />
            </div>

            {/* Live Preview */}
            {(form.name || form.date) && (
              <div style={{
                background: 'linear-gradient(135deg,#EFF6FF,#F0FDF4)',
                border: '1.5px solid #BFDBFE', borderRadius: 12,
                padding: '12px 16px', marginBottom: 4,
                display: 'flex', alignItems: 'center', gap: 12,
              }}>
                <span style={{ fontSize: 24 }}>{typeEmoji(form.type)}</span>
                <div>
                  <div style={{ fontWeight: 700, color: '#111827', fontSize: 14 }}>{form.name || 'Holiday Name'}</div>
                  <div style={{ fontSize: 12, color: '#374151', marginTop: 2 }}>
                    {form.date ? formatDateFull(form.date) : 'Select a date'}
                  </div>
                </div>
              </div>
            )}

            <div className="mf">
              <button className="btn btn-g" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-p" onClick={save} disabled={!form.name || !form.date} style={{ opacity: (!form.name || !form.date) ? 0.55 : 1 }}>
                {editId ? '✓ Save Changes' : '+ Add Holiday'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="modal-bg" onClick={e => e.target === e.currentTarget && setDeleteConfirm(null)}>
          <div className="modal-box" style={{ maxWidth: 360 }}>
            <div style={{ textAlign: 'center', padding: '16px 0 20px' }}>
              <div style={{ fontSize: 44, marginBottom: 12 }}>🗑</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: '#111827', marginBottom: 8 }}>Delete Holiday?</div>
              <div style={{ fontSize: 13, color: '#6B7280' }}>This holiday will be permanently removed.</div>
            </div>
            <div className="mf">
              <button className="btn btn-g" onClick={() => setDeleteConfirm(null)}>Cancel</button>
              <button className="btn btn-no" onClick={doDelete}>Yes, Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
