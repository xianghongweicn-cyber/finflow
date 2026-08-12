import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { ApprovalRecord, ExpenseClaim, ExpenseItem, Receipt, UserRole } from './types'
import { createWorkflow, roleMeta, seedClaims, uid } from './data'

type Page = 'dashboard' | 'new' | 'mine' | 'approvals' | 'detail'
type IconName = 'grid' | 'plus' | 'file' | 'check' | 'menu' | 'bell' | 'search' | 'arrow' | 'upload' | 'trash' | 'eye' | 'clock' | 'wallet' | 'trend' | 'users' | 'close' | 'chevron' | 'receipt' | 'calendar' | 'briefcase' | 'info' | 'empty'

const paths: Record<IconName, ReactNode> = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></>,
  plus: <><path d="M12 5v14M5 12h14"/></>, file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></>,
  check: <><path d="m5 12 4 4L19 6"/></>, menu: <><path d="M4 6h16M4 12h16M4 18h16"/></>, bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
  search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>, arrow: <><path d="m9 18 6-6-6-6"/></>, upload: <><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></>,
  trash: <><path d="M3 6h18M8 6V4h8v2M19 6l-1 15H6L5 6M10 11v6M14 11v6"/></>, eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>, wallet: <><path d="M3 6h16a2 2 0 0 1 2 2v11H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h15v3"/><path d="M16 12h5"/></>,
  trend: <><path d="m3 17 6-6 4 4 8-9"/><path d="M15 6h6v6"/></>, users: <><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M8.5 11a4 4 0 1 0 0-8M17 11l2 2 4-5"/></>,
  close: <><path d="M6 6l12 12M18 6 6 18"/></>, chevron: <><path d="m8 10 4 4 4-4"/></>, receipt: <><path d="M6 2h12v20l-3-2-3 2-3-2-3 2V2zM9 7h6M9 11h6M9 15h4"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>, briefcase: <><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M8 7V4h8v3M2 12h20M10 12v2h4v-2"/></>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/></>, empty: <><path d="M4 5h16v14H4zM4 9h16M9 13h6"/></>,
}
function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

const statusMeta = {
  draft: { label: '草稿', tone: 'neutral' }, pending: { label: '审批中', tone: 'warning' }, returned: { label: '待修改', tone: 'violet' }, approved: { label: '已通过', tone: 'success' }, rejected: { label: '已驳回', tone: 'danger' },
} as const
const actionLabels = { submitted: '提交申请', resubmitted: '重新提交', approved: '审批通过', returned: '退回修改', rejected: '驳回申请' }
const money = (n: number) => `¥${n.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}`
const today = () => new Date().toISOString().slice(0, 10)
const now = () => new Date().toLocaleString('zh-CN', { hour12: false }).replaceAll('/', '-')

function Status({ status }: { status: ExpenseClaim['status'] }) {
  const m = statusMeta[status]
  return <span className={`status status-${m.tone}`}><i />{m.label}</span>
}

function Workflow({ claim }: { claim: ExpenseClaim }) {
  if (!claim.workflow.length) return <div className="workflow-empty"><Icon name="info" /> 保存为草稿后，提交时将根据金额自动生成审批流程</div>
  return <div className="workflow" aria-label="审批流程">
    <div className="workflow-step is-done"><div className="step-dot"><Icon name="check" size={15}/></div><div><b>申请人提交</b><span>{claim.applicant}</span></div></div>
    {claim.workflow.map((node, index) => <div className={`workflow-step is-${node.status}`} key={node.id}>
      <div className="step-line" />
      <div className="step-dot">{node.status === 'approved' ? <Icon name="check" size={15}/> : index + 2}</div>
      <div><b>{node.label}</b><span>{node.status === 'approved' ? '已完成' : node.status === 'active' ? '等待处理' : node.status === 'returned' ? '已退回' : node.status === 'rejected' ? '已驳回' : '尚未开始'}</span></div>
    </div>)}
  </div>
}

function EmptyState({ title, text }: { title: string; text: string }) {
  return <div className="empty"><div className="empty-icon"><Icon name="empty" size={30}/></div><h3>{title}</h3><p>{text}</p></div>
}

interface FormProps { claim?: ExpenseClaim; onCancel: () => void; onSave: (claim: ExpenseClaim, submit: boolean) => void; notify: (message: string, type?: 'success' | 'error') => void }
function ClaimForm({ claim, onCancel, onSave, notify }: FormProps) {
  const [title, setTitle] = useState(claim?.title ?? '')
  const [type, setType] = useState(claim?.type ?? '差旅交通')
  const [date, setDate] = useState(claim?.date ?? today())
  const [project, setProject] = useState(claim?.project ?? '')
  const [description, setDescription] = useState(claim?.description ?? '')
  const [items, setItems] = useState<ExpenseItem[]>(claim?.items.length ? claim.items : [{ id: uid(), category: '交通费', date: today(), amount: 0, note: '' }])
  const [receipts, setReceipts] = useState<Receipt[]>(claim?.receipts ?? [])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const inputRef = useRef<HTMLInputElement>(null)
  const total = items.reduce((sum, item) => sum + Number(item.amount || 0), 0)

  const updateItem = (id: string, key: keyof ExpenseItem, value: string | number) => setItems(items.map(i => i.id === id ? { ...i, [key]: value } : i))
  const addFiles = (files: FileList | File[]) => {
    const next = [...receipts]
    for (const file of Array.from(files)) {
      if (!['image/jpeg', 'image/png', 'application/pdf'].includes(file.type)) { notify(`${file.name} 格式不支持`, 'error'); continue }
      if (file.size > 10 * 1024 * 1024) { notify(`${file.name} 超过 10 MB`, 'error'); continue }
      if (next.some(r => r.name === file.name && r.size === file.size)) { notify(`${file.name} 已经上传`, 'error'); continue }
      next.push({ id: uid(), name: file.name, type: file.type, size: file.size, url: URL.createObjectURL(file) })
    }
    setReceipts(next)
  }
  const validate = () => {
    const e: Record<string, string> = {}
    if (!title.trim()) e.title = '请填写报销标题'
    if (!project.trim()) e.project = '请选择项目或成本中心'
    if (!date) e.date = '请选择发生日期'
    if (!items.length || items.some(i => !i.category || !i.date || Number(i.amount) <= 0)) e.items = '请完整填写费用明细，金额需大于 0'
    if (total <= 0) e.amount = '报销金额必须大于 0'
    if (!receipts.length) e.receipts = '请至少上传一份报销凭证'
    if (receipts.some(r => r.missing && !r.url)) e.receipts = '刷新后原临时凭证已失效，请删除并重新上传'
    setErrors(e); return Object.keys(e).length === 0
  }
  const build = (): ExpenseClaim => ({
    id: claim?.id ?? uid(), claimNo: claim?.claimNo ?? `BX-2026-${today().replaceAll('-', '').slice(4)}-${String(Date.now()).slice(-3)}`,
    title: title.trim() || '未命名报销', type, date, project, description, applicant: '相宏伟', department: '商业产品部',
    createdAt: claim?.createdAt ?? now(), updatedAt: now(), status: claim?.status ?? 'draft', amount: total, items, receipts,
    workflow: claim?.workflow ?? [], records: claim?.records ?? [],
  })
  const submit = () => { if (!validate()) { notify('请检查表单中的必填信息', 'error'); return } onSave(build(), true) }
  const saveDraft = () => onSave(build(), false)

  return <div className="form-layout">
    <div className="form-main">
      <section className="card form-card"><div className="section-head"><div><span className="eyebrow">STEP 01</span><h2>基本信息</h2></div><span className="required-hint"><i /> 为必填项</span></div>
        <div className="form-grid">
          <label className="field span-2"><span>报销标题 <em>*</em></span><input className={errors.title ? 'invalid' : ''} value={title} onChange={e => setTitle(e.target.value)} placeholder="例如：上海客户拜访差旅费" />{errors.title && <small>{errors.title}</small>}</label>
          <label className="field"><span>报销类型 <em>*</em></span><select value={type} onChange={e => setType(e.target.value)}><option>差旅交通</option><option>业务招待</option><option>办公采购</option><option>培训会议</option><option>通讯费用</option><option>其他费用</option></select></label>
          <label className="field"><span>发生日期 <em>*</em></span><input type="date" value={date} onChange={e => setDate(e.target.value)} max={today()} />{errors.date && <small>{errors.date}</small>}</label>
          <label className="field span-2"><span>项目 / 成本中心 <em>*</em></span><select className={errors.project ? 'invalid' : ''} value={project} onChange={e => setProject(e.target.value)}><option value="">请选择归属项目</option><option>华东区客户拓展 / CC-3102</option><option>产品研发 / CC-2201</option><option>市场洞察 / CC-4103</option><option>日常运营 / CC-1001</option></select>{errors.project && <small>{errors.project}</small>}</label>
          <label className="field span-2"><span>报销说明</span><textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} placeholder="补充说明费用用途、参与人员等信息" /></label>
        </div>
      </section>

      <section className="card form-card"><div className="section-head"><div><span className="eyebrow">STEP 02</span><h2>费用明细</h2></div><button className="text-button" onClick={() => setItems([...items, { id: uid(), category: '交通费', date, amount: 0, note: '' }])}><Icon name="plus" size={17}/> 添加明细</button></div>
        <div className="items-table">
          <div className="item-row item-head"><span>费用类型</span><span>日期</span><span>金额（元）</span><span>说明</span><span /></div>
          {items.map(item => <div className="item-row" key={item.id}>
            <select aria-label="费用类型" value={item.category} onChange={e => updateItem(item.id, 'category', e.target.value)}><option>交通费</option><option>住宿费</option><option>餐饮费</option><option>会议费</option><option>办公用品</option><option>市内交通</option><option>其他</option></select>
            <input aria-label="费用日期" type="date" value={item.date} max={today()} onChange={e => updateItem(item.id, 'date', e.target.value)} />
            <div className="money-input"><span>¥</span><input aria-label="费用金额" type="number" min="0" step="0.01" value={item.amount || ''} placeholder="0.00" onChange={e => updateItem(item.id, 'amount', Number(e.target.value))} /></div>
            <input aria-label="费用说明" value={item.note} placeholder="用途说明" onChange={e => updateItem(item.id, 'note', e.target.value)} />
            <button className="icon-button danger" aria-label="删除明细" disabled={items.length === 1} onClick={() => setItems(items.filter(i => i.id !== item.id))}><Icon name="trash" size={18}/></button>
          </div>)}
        </div>
        {errors.items && <p className="form-error">{errors.items}</p>}
        <div className="total-row"><span>报销总额</span><strong>{money(total)}</strong></div>
      </section>

      <section className="card form-card"><div className="section-head"><div><span className="eyebrow">STEP 03</span><h2>报销凭证</h2></div><span className="file-help">JPG、PNG、PDF · 单个不超过 10 MB</span></div>
        <div className={`dropzone ${errors.receipts ? 'invalid' : ''}`} role="button" tabIndex={0} onClick={() => inputRef.current?.click()} onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); addFiles(e.dataTransfer.files) }}>
          <input ref={inputRef} type="file" multiple accept="image/jpeg,image/png,application/pdf" hidden onChange={e => e.target.files && addFiles(e.target.files)} />
          <div className="upload-icon"><Icon name="upload" size={25}/></div><div><b>拖拽凭证到这里，或 <u>点击上传</u></b><span>支持同时上传多张发票或 PDF 文件</span></div>
        </div>
        {errors.receipts && <p className="form-error">{errors.receipts}</p>}
        {!!receipts.length && <div className="file-list">{receipts.map(r => <div className={`file-item ${r.missing && !r.url ? 'file-missing' : ''}`} key={r.id}>
          <div className="file-thumb">{r.type === 'application/pdf' ? 'PDF' : <Icon name="receipt" size={21}/>}</div><div className="file-meta"><b>{r.name}</b><span>{(r.size / 1024 / 1024).toFixed(2)} MB {r.missing && !r.url ? '· 预览已失效，请重新上传' : '· 已就绪'}</span></div>
          <button className="icon-button" aria-label="预览凭证" onClick={() => r.url ? window.open(r.url, '_blank') : notify('该临时凭证已失效，请重新上传', 'error')}><Icon name="eye" size={18}/></button>
          <button className="icon-button danger" aria-label="删除凭证" onClick={() => { if (r.url) URL.revokeObjectURL(r.url); setReceipts(receipts.filter(x => x.id !== r.id)) }}><Icon name="trash" size={18}/></button>
        </div>)}</div>}
      </section>
    </div>
    <aside className="form-aside">
      <div className="card summary-card"><h3>申请摘要</h3><div className="summary-amount"><span>报销总额</span><strong>{money(total)}</strong></div><dl><div><dt>申请人</dt><dd>相宏伟</dd></div><div><dt>所属部门</dt><dd>商业产品部</dd></div><div><dt>费用明细</dt><dd>{items.length} 条</dd></div><div><dt>报销凭证</dt><dd>{receipts.length} 份</dd></div></dl><div className="tier-note"><Icon name="info" size={17}/><span>{total <= 1000 ? '提交后由直属主管审批' : total <= 5000 ? '提交后依次由直属主管、财务审批' : '提交后依次由直属主管、财务、财务总监审批'}</span></div></div>
      <div className="aside-actions"><button className="button secondary" onClick={onCancel}>取消</button><button className="button ghost" onClick={saveDraft}>保存草稿</button><button className="button primary" onClick={submit}>提交审批 <Icon name="arrow" size={17}/></button></div>
    </aside>
  </div>
}

function App() {
  const [claims, setClaims] = useState<ExpenseClaim[]>(() => {
    try {
      const stored = localStorage.getItem('finflow-claims-v1')
      const saved: ExpenseClaim[] = stored ? JSON.parse(stored) : seedClaims
      return saved.map(claim => ({
        ...claim,
        applicant: claim.applicant === '林晓舟' ? '相宏伟' : claim.applicant,
        records: claim.records.map(record => ({ ...record, actor: record.actor === '林晓舟' ? '相宏伟' : record.actor })),
      }))
    } catch { return seedClaims }
  })
  const [page, setPage] = useState<Page>('dashboard')
  const [role, setRole] = useState<UserRole>('employee')
  const [selectedId, setSelectedId] = useState<string>('claim-001')
  const [editingId, setEditingId] = useState<string | undefined>()
  const [drawer, setDrawer] = useState(false)
  const [roleOpen, setRoleOpen] = useState(false)
  const [approvalFilter, setApprovalFilter] = useState<'todo' | 'done'>('todo')
  const [approvalModal, setApprovalModal] = useState<{ claim: ExpenseClaim; action: 'approved' | 'returned' | 'rejected' } | null>(null)
  const [comment, setComment] = useState('')
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

  useEffect(() => {
    const serializable = claims.map(c => ({ ...c, receipts: c.receipts.map(({ url: _url, ...r }) => ({ ...r, missing: true })) }))
    localStorage.setItem('finflow-claims-v1', JSON.stringify(serializable))
  }, [claims])
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(null), 3000); return () => clearTimeout(t) }, [toast])
  const notify = (message: string, type: 'success' | 'error' = 'success') => setToast({ message, type })
  const selected = claims.find(c => c.id === selectedId)
  const activeForRole = (c: ExpenseClaim) => c.status === 'pending' && c.workflow.some(n => n.status === 'active' && n.role === role)
  const todo = claims.filter(activeForRole)
  const handled = claims.filter(c => c.records.some(r => r.role === role && ['approved', 'returned', 'rejected'].includes(r.action)))

  const navigate = (next: Page) => { setPage(next); setDrawer(false); if (next === 'new') setEditingId(undefined) }
  const openDetail = (id: string) => { setSelectedId(id); setPage('detail') }
  const editClaim = (id: string) => { setEditingId(id); setPage('new') }
  const saveClaim = (draft: ExpenseClaim, submit: boolean) => {
    const exists = claims.some(c => c.id === draft.id)
    let next = draft
    if (submit) {
      const resubmit = draft.status === 'returned'
      const record: ApprovalRecord = { id: uid(), role: 'employee', actor: '相宏伟', action: resubmit ? 'resubmitted' : 'submitted', comment: resubmit ? '补充材料后重新提交' : '发起报销申请', timestamp: now() }
      next = { ...draft, status: 'pending', workflow: createWorkflow(draft.amount), records: [...draft.records, record] }
    } else if (!exists || draft.status === 'draft') next = { ...draft, status: 'draft' }
    setClaims(exists ? claims.map(c => c.id === next.id ? next : c) : [next, ...claims])
    notify(submit ? '报销申请已提交，审批流程已启动' : '草稿已保存')
    setSelectedId(next.id); setPage(submit ? 'detail' : 'mine')
  }
  const approve = () => {
    if (!approvalModal) return
    if (approvalModal.action !== 'approved' && !comment.trim()) { notify('退回或驳回时必须填写审批意见', 'error'); return }
    const { claim, action } = approvalModal
    if (!activeForRole(claim)) { notify('当前角色无权处理此申请', 'error'); return }
    const workflow = claim.workflow.map(n => ({ ...n }))
    const idx = workflow.findIndex(n => n.status === 'active' && n.role === role)
    workflow[idx].status = action
    workflow[idx].completedAt = now()
    let status: ExpenseClaim['status'] = action === 'returned' ? 'returned' : action === 'rejected' ? 'rejected' : 'pending'
    if (action === 'approved') {
      if (workflow[idx + 1]) workflow[idx + 1].status = 'active'
      else status = 'approved'
    }
    const record: ApprovalRecord = { id: uid(), role, actor: roleMeta[role].name, action, comment: comment.trim() || '同意，信息核验无误。', timestamp: now() }
    setClaims(claims.map(c => c.id === claim.id ? { ...c, status, workflow, records: [...c.records, record], updatedAt: now() } : c))
    setApprovalModal(null); setComment(''); notify(action === 'approved' ? '审批已通过' : action === 'returned' ? '已退回申请人修改' : '申请已驳回')
  }

  const nav = [
    { id: 'dashboard' as Page, icon: 'grid' as IconName, label: '工作台' },
    { id: 'new' as Page, icon: 'plus' as IconName, label: '新建报销' },
    { id: 'mine' as Page, icon: 'file' as IconName, label: '我的报销' },
    { id: 'approvals' as Page, icon: 'check' as IconName, label: '审批中心', badge: todo.length },
  ]
  const title = page === 'dashboard' ? '工作台' : page === 'new' ? (editingId ? '编辑报销' : '新建报销') : page === 'mine' ? '我的报销' : page === 'approvals' ? '审批中心' : '报销详情'

  return <div className="app-shell">
    {drawer && <div className="scrim" onClick={() => setDrawer(false)} />}
    <aside className={`sidebar ${drawer ? 'open' : ''}`}>
      <div className="brand"><div className="brand-mark"><Icon name="trend" size={22}/></div><div><b>FinFlow</b><span>智能财务</span></div><button className="mobile-close" onClick={() => setDrawer(false)}><Icon name="close"/></button></div>
      <nav>{nav.map(item => <button key={item.id} className={(page === item.id || (page === 'detail' && item.id === 'mine')) ? 'active' : ''} onClick={() => navigate(item.id)}><Icon name={item.icon}/><span>{item.label}</span>{item.badge ? <em>{item.badge}</em> : null}</button>)}</nav>
      <div className="side-help"><div className="help-icon"><Icon name="info"/></div><b>需要帮助？</b><span>查看报销制度与常见问题</span><button>查看指南</button></div>
      <div className="side-user"><div className="avatar">相</div><div><b>相宏伟</b><span>商业产品部</span></div><Icon name="chevron" size={17}/></div>
    </aside>
    <main className="main">
      <header className="topbar">
        <div className="topbar-title"><button className="menu-button" onClick={() => setDrawer(true)}><Icon name="menu"/></button><div><span>财务报销中心</span><h1>{title}</h1></div></div>
        <div className="top-actions"><button className="icon-button search-button"><Icon name="search"/></button><button className="icon-button bell-button"><Icon name="bell"/><i /></button><div className="role-picker"><button onClick={() => setRoleOpen(!roleOpen)}><div className={`avatar role-${role}`}>{roleMeta[role].initials}</div><div><span>当前身份</span><b>{roleMeta[role].label}</b></div><Icon name="chevron" size={16}/></button>{roleOpen && <div className="role-menu">{(Object.keys(roleMeta) as UserRole[]).map(r => <button className={r === role ? 'selected' : ''} key={r} onClick={() => { setRole(r); setRoleOpen(false); if (r !== 'employee') setPage('approvals') }}><div className={`avatar role-${r}`}>{roleMeta[r].initials}</div><div><b>{roleMeta[r].label}</b><span>{roleMeta[r].name}</span></div>{r === role && <Icon name="check" size={17}/>}</button>)}</div>}</div></div>
      </header>

      <div className="content">
        {page === 'dashboard' && <Dashboard claims={claims} todo={todo.length} onNew={() => navigate('new')} onDetail={openDetail} />}
        {page === 'new' && <><div className="page-intro"><div><p>填写费用信息并上传报销凭证，提交后将自动匹配审批流程。</p></div><button className="back-link" onClick={() => navigate('mine')}>返回列表</button></div><ClaimForm claim={editingId ? claims.find(c => c.id === editingId) : undefined} onCancel={() => navigate('mine')} onSave={saveClaim} notify={notify}/></>}
        {page === 'mine' && <ClaimsPage claims={claims} onNew={() => navigate('new')} onDetail={openDetail} onEdit={editClaim} />}
        {page === 'approvals' && <Approvals claims={approvalFilter === 'todo' ? todo : handled} filter={approvalFilter} setFilter={setApprovalFilter} role={role} onDetail={openDetail} onAction={(claim, action) => { setApprovalModal({ claim, action }); setComment('') }} />}
        {page === 'detail' && selected && <Detail claim={selected} role={role} canApprove={activeForRole(selected)} onBack={() => navigate(role === 'employee' ? 'mine' : 'approvals')} onEdit={() => editClaim(selected.id)} onAction={action => { setApprovalModal({ claim: selected, action }); setComment('') }} />}
      </div>
    </main>
    {approvalModal && <div className="modal-wrap" role="dialog" aria-modal="true"><div className="modal"><div className="modal-head"><div className={`modal-symbol ${approvalModal.action}`}><Icon name={approvalModal.action === 'approved' ? 'check' : approvalModal.action === 'returned' ? 'arrow' : 'close'} /></div><div><h2>{approvalModal.action === 'approved' ? '确认审批通过' : approvalModal.action === 'returned' ? '退回申请人修改' : '确认驳回申请'}</h2><p>{approvalModal.claim.title} · {money(approvalModal.claim.amount)}</p></div><button className="icon-button" onClick={() => setApprovalModal(null)}><Icon name="close"/></button></div><label className="field"><span>审批意见 {approvalModal.action !== 'approved' && <em>*</em>}</span><textarea autoFocus rows={4} value={comment} onChange={e => setComment(e.target.value)} placeholder={approvalModal.action === 'approved' ? '可填写审批意见（选填）' : '请说明原因，申请人将看到该意见'} /></label><div className="modal-actions"><button className="button secondary" onClick={() => setApprovalModal(null)}>取消</button><button className={`button ${approvalModal.action === 'approved' ? 'primary' : 'danger-fill'}`} onClick={approve}>确认{approvalModal.action === 'approved' ? '通过' : approvalModal.action === 'returned' ? '退回' : '驳回'}</button></div></div></div>}
    {toast && <div className={`toast ${toast.type}`}><Icon name={toast.type === 'success' ? 'check' : 'info'} /><span>{toast.message}</span></div>}
  </div>
}

function Dashboard({ claims, todo, onNew, onDetail }: { claims: ExpenseClaim[]; todo: number; onNew: () => void; onDetail: (id: string) => void }) {
  const pending = claims.filter(c => c.status === 'pending').length
  const approved = claims.filter(c => c.status === 'approved').length
  const total = claims.filter(c => c.status !== 'draft' && c.status !== 'rejected').reduce((s, c) => s + c.amount, 0)
  const cards = [
    { label: '本月报销金额', value: money(total), sub: '较上月 +12.6%', icon: 'wallet' as IconName, tone: 'teal' },
    { label: '待我审批', value: String(todo), sub: todo ? '请及时处理' : '暂无待办', icon: 'users' as IconName, tone: 'amber' },
    { label: '审批处理中', value: String(pending), sub: '平均 1.8 天完成', icon: 'clock' as IconName, tone: 'blue' },
    { label: '本月已通过', value: String(approved), sub: '通过率 92%', icon: 'check' as IconName, tone: 'violet' },
  ]
  return <>
    <div className="hero"><div><span className="hero-tag">AUGUST · 财务周期</span><h2>早上好，相宏伟</h2><p>高效处理每一笔费用，让报销变得简单清晰。</p></div><button className="button light" onClick={onNew}><Icon name="plus" size={18}/> 新建报销申请</button><div className="hero-art"><span/><span/><span/></div></div>
    <div className="metric-grid">{cards.map(c => <div className="metric card" key={c.label}><div className={`metric-icon ${c.tone}`}><Icon name={c.icon}/></div><div><span>{c.label}</span><strong>{c.value}</strong><small>{c.sub}</small></div></div>)}</div>
    <div className="dashboard-grid"><section className="card"><div className="card-head"><div><h2>近期报销</h2><p>查看近期提交与审批状态</p></div><button className="text-button">查看全部 <Icon name="arrow" size={16}/></button></div><ClaimTable claims={claims.slice(0, 4)} onDetail={onDetail}/></section>
      <section className="card insight"><div className="card-head"><div><h2>费用概览</h2><p>本月分类占比</p></div><button className="period">本月 <Icon name="chevron" size={15}/></button></div><div className="donut-wrap"><div className="donut"><div><strong>¥12.9k</strong><span>费用合计</span></div></div></div><div className="legend"><div><i className="c1"/><span>差旅交通</span><b>52%</b></div><div><i className="c2"/><span>培训会议</span><b>23%</b></div><div><i className="c3"/><span>办公采购</span><b>15%</b></div><div><i className="c4"/><span>其他费用</span><b>10%</b></div></div></section></div>
  </>
}

function ClaimTable({ claims, onDetail, onEdit }: { claims: ExpenseClaim[]; onDetail: (id: string) => void; onEdit?: (id: string) => void }) {
  return <div className="table-wrap"><table><thead><tr><th>报销事项</th><th>提交日期</th><th>金额</th><th>状态</th><th>操作</th></tr></thead><tbody>{claims.map(c => <tr key={c.id}><td><button className="claim-title" onClick={() => onDetail(c.id)}><span className="type-icon"><Icon name="receipt" size={18}/></span><span><b>{c.title}</b><small>{c.claimNo}</small></span></button></td><td>{c.date}</td><td><strong>{money(c.amount)}</strong></td><td><Status status={c.status}/></td><td><div className="row-actions">{onEdit && (c.status === 'draft' || c.status === 'returned') && <button onClick={() => onEdit(c.id)}>编辑</button>}<button onClick={() => onDetail(c.id)}>详情</button></div></td></tr>)}</tbody></table></div>
}

function ClaimsPage({ claims, onNew, onDetail, onEdit }: { claims: ExpenseClaim[]; onNew: () => void; onDetail: (id: string) => void; onEdit: (id: string) => void }) {
  const [filter, setFilter] = useState<'all' | ExpenseClaim['status']>('all')
  const [query, setQuery] = useState('')
  const shown = claims.filter(c => (filter === 'all' || c.status === filter) && (c.title.includes(query) || c.claimNo.includes(query)))
  return <section className="card list-card"><div className="list-top"><div><h2>我的报销申请</h2><p>共 {claims.length} 条记录，跟踪每一笔费用的处理进度。</p></div><button className="button primary" onClick={onNew}><Icon name="plus" size={17}/> 新建报销</button></div><div className="list-tools"><div className="tabs">{([['all','全部'],['draft','草稿'],['pending','审批中'],['returned','待修改'],['approved','已通过'],['rejected','已驳回']] as const).map(([v,l]) => <button className={filter === v ? 'active' : ''} onClick={() => setFilter(v)} key={v}>{l}{v !== 'all' && <span>{claims.filter(c => c.status === v).length}</span>}</button>)}</div><label className="search"><Icon name="search" size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="搜索标题或单号" /></label></div>{shown.length ? <ClaimTable claims={shown} onDetail={onDetail} onEdit={onEdit}/> : <EmptyState title="没有匹配的报销" text="调整筛选条件，或新建一笔报销申请。"/>}</section>
}

function Approvals({ claims, filter, setFilter, role, onDetail, onAction }: { claims: ExpenseClaim[]; filter: 'todo' | 'done'; setFilter: (v: 'todo' | 'done') => void; role: UserRole; onDetail: (id: string) => void; onAction: (c: ExpenseClaim, a: 'approved' | 'returned' | 'rejected') => void }) {
  if (role === 'employee') return <div className="card no-access"><div className="no-access-icon"><Icon name="users" size={31}/></div><h2>切换审批身份以查看待办</h2><p>请在右上角切换为直属主管、财务或财务总监。</p></div>
  return <><div className="approval-banner"><div><span>审批工作台</span><h2>{roleMeta[role].name}，有 {filter === 'todo' ? claims.length : 0} 项报销待处理</h2><p>审批操作会实时更新工作流，并记录完整审计轨迹。</p></div><div className="approval-stat"><strong>{claims.length}</strong><span>{filter === 'todo' ? '当前待办' : '已处理'}</span></div></div><section className="card list-card"><div className="list-tools approval-tools"><div className="tabs"><button className={filter === 'todo' ? 'active' : ''} onClick={() => setFilter('todo')}>待我审批</button><button className={filter === 'done' ? 'active' : ''} onClick={() => setFilter('done')}>已处理</button></div></div>{claims.length ? <div className="approval-list">{claims.map(c => <article className="approval-item" key={c.id}><div className="approval-main"><div className="approval-top"><div className="avatar">{c.applicant.slice(0, 1)}</div><div><h3>{c.title}</h3><p>{c.applicant} · {c.department} · {c.claimNo}</p></div><Status status={c.status}/></div><div className="approval-facts"><div><Icon name="calendar"/><span>发生日期<b>{c.date}</b></span></div><div><Icon name="briefcase"/><span>成本中心<b>{c.project.split('/')[0]}</b></span></div><div><Icon name="receipt"/><span>报销凭证<b>{c.receipts.length} 份</b></span></div></div><Workflow claim={c}/></div><div className="approval-side"><span>报销金额</span><strong>{money(c.amount)}</strong><button className="button secondary" onClick={() => onDetail(c.id)}>查看详情</button>{filter === 'todo' && <><button className="button primary" onClick={() => onAction(c, 'approved')}><Icon name="check" size={17}/> 审批通过</button><div><button onClick={() => onAction(c, 'returned')}>退回</button><button className="reject-link" onClick={() => onAction(c, 'rejected')}>驳回</button></div></>}</div></article>)}</div> : <EmptyState title={filter === 'todo' ? '待办已全部处理' : '暂无审批记录'} text={filter === 'todo' ? '当前没有需要你处理的报销申请。' : '处理过的报销将在这里显示。'}/>}</section></>
}

function Detail({ claim, role, canApprove, onBack, onEdit, onAction }: { claim: ExpenseClaim; role: UserRole; canApprove: boolean; onBack: () => void; onEdit: () => void; onAction: (a: 'approved' | 'returned' | 'rejected') => void }) {
  return <><button className="back-link detail-back" onClick={onBack}>← 返回列表</button><div className="detail-head card"><div><div className="detail-title"><span className="type-icon large"><Icon name="receipt"/></span><div><div><Status status={claim.status}/><span className="claim-no">{claim.claimNo}</span></div><h2>{claim.title}</h2><p>由 {claim.applicant} 于 {claim.createdAt} 提交</p></div></div></div><div className="detail-amount"><span>报销金额</span><strong>{money(claim.amount)}</strong></div></div>
    <div className="detail-grid"><div className="detail-main"><section className="card detail-card"><div className="card-head"><div><h2>审批进度</h2><p>当前流程与节点状态</p></div></div><Workflow claim={claim}/></section><section className="card detail-card"><div className="card-head"><div><h2>报销信息</h2><p>申请基本信息与费用说明</p></div></div><div className="info-grid"><div><span>报销类型</span><b>{claim.type}</b></div><div><span>发生日期</span><b>{claim.date}</b></div><div><span>所属部门</span><b>{claim.department}</b></div><div><span>项目 / 成本中心</span><b>{claim.project}</b></div><div className="span-2"><span>报销说明</span><b>{claim.description || '未填写说明'}</b></div></div></section><section className="card detail-card"><div className="card-head"><div><h2>费用明细</h2><p>{claim.items.length} 条费用记录</p></div></div><div className="detail-items">{claim.items.map(i => <div key={i.id}><span>{i.category}</span><span>{i.date}</span><span>{i.note || '—'}</span><strong>{money(i.amount)}</strong></div>)}</div><div className="detail-total"><span>合计</span><strong>{money(claim.amount)}</strong></div></section><section className="card detail-card"><div className="card-head"><div><h2>报销凭证</h2><p>{claim.receipts.length} 份附件</p></div></div>{claim.receipts.length ? <div className="receipt-grid">{claim.receipts.map(r => <button key={r.id} onClick={() => r.url && window.open(r.url, '_blank')}><div><Icon name="receipt" size={24}/></div><span><b>{r.name}</b><small>{(r.size/1024/1024).toFixed(2)} MB{r.missing && !r.url ? ' · 预览已失效' : ''}</small></span><Icon name="eye" size={18}/></button>)}</div> : <p className="muted">暂无凭证</p>}</section></div>
      <aside className="detail-aside">{(canApprove || (role === 'employee' && (claim.status === 'draft' || claim.status === 'returned'))) && <section className="card action-card"><h3>{canApprove ? '审批操作' : '申请操作'}</h3>{canApprove ? <><button className="button primary" onClick={() => onAction('approved')}><Icon name="check" size={17}/> 审批通过</button><button className="button secondary" onClick={() => onAction('returned')}>退回修改</button><button className="button reject-outline" onClick={() => onAction('rejected')}>驳回申请</button></> : <button className="button primary" onClick={onEdit}><Icon name="file" size={17}/> 编辑并提交</button>}</section>}<section className="card history"><h3>审批记录</h3><div className="timeline">{[...claim.records].reverse().map((r, idx) => <div key={r.id}><i className={`record-${r.action}`}><Icon name={r.action === 'approved' ? 'check' : r.action === 'rejected' ? 'close' : r.action === 'returned' ? 'arrow' : 'file'} size={14}/></i><div><b>{actionLabels[r.action]}</b><span>{r.actor} · {roleMeta[r.role].label}</span><p>{r.comment}</p><time>{r.timestamp}</time></div>{idx < claim.records.length - 1 && <em/>}</div>)}</div>{!claim.records.length && <p className="muted">草稿尚未提交，暂无审批记录。</p>}</section></aside></div></>
}

export default App
