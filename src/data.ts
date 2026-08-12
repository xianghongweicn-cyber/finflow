import type { ExpenseClaim, UserRole, WorkflowNode } from './types'

export const roleMeta: Record<UserRole, { label: string; name: string; initials: string }> = {
  employee: { label: '员工', name: '相宏伟', initials: '相' },
  manager: { label: '直属主管', name: '陈思远', initials: '陈' },
  finance: { label: '财务', name: '周雨桐', initials: '周' },
  director: { label: '财务总监', name: '沈安然', initials: '沈' },
}

const id = () => Math.random().toString(36).slice(2, 10)
export const uid = id

export function createWorkflow(amount: number): WorkflowNode[] {
  const roles: Array<{ role: 'manager' | 'finance' | 'director'; label: string }> = [
    { role: 'manager', label: '直属主管' },
  ]
  if (amount > 1000) roles.push({ role: 'finance', label: '财务审核' })
  if (amount > 5000) roles.push({ role: 'director', label: '财务总监' })
  return roles.map((item, index) => ({ id: id(), ...item, status: index === 0 ? 'active' : 'waiting' }))
}

const day = (offset: number) => {
  const d = new Date(); d.setDate(d.getDate() + offset)
  return d.toISOString().slice(0, 10)
}
const stamp = (offset: number, time = '09:30') => `${day(offset)} ${time}`
const receipt = (name: string) => ({ id: id(), name, type: 'image/jpeg', size: 1284000, missing: true })

export const seedClaims: ExpenseClaim[] = [
  {
    id: 'claim-001', claimNo: 'BX-2026-0811-001', title: '上海客户拜访差旅费', type: '差旅交通', date: day(-2),
    project: '华东区客户拓展 / CC-3102', description: '拜访重点客户，包含高铁票、酒店及市内交通。', applicant: '相宏伟', department: '商业产品部',
    createdAt: stamp(-3), updatedAt: stamp(-1, '14:20'), status: 'pending', amount: 6820,
    items: [
      { id: id(), category: '交通费', date: day(-2), amount: 860, note: '往返高铁' },
      { id: id(), category: '住宿费', date: day(-2), amount: 5460, note: '2晚酒店' },
      { id: id(), category: '市内交通', date: day(-1), amount: 500, note: '出租车' },
    ], receipts: [receipt('高铁电子客票.jpg'), receipt('酒店增值税发票.jpg')],
    workflow: [
      { id: id(), role: 'manager', label: '直属主管', status: 'approved', completedAt: stamp(-1, '14:20') },
      { id: id(), role: 'finance', label: '财务审核', status: 'active' },
      { id: id(), role: 'director', label: '财务总监', status: 'waiting' },
    ],
    records: [
      { id: id(), role: 'employee', actor: '相宏伟', action: 'submitted', comment: '发起报销申请', timestamp: stamp(-2, '18:02') },
      { id: id(), role: 'manager', actor: '陈思远', action: 'approved', comment: '行程与客户拜访安排一致，同意。', timestamp: stamp(-1, '14:20') },
    ],
  },
  {
    id: 'claim-002', claimNo: 'BX-2026-0810-006', title: '产品团队月度工作餐', type: '业务招待', date: day(-5), project: '产品研发 / CC-2201',
    description: '版本上线冲刺工作餐。', applicant: '相宏伟', department: '商业产品部', createdAt: stamp(-5), updatedAt: stamp(-4), status: 'approved', amount: 860,
    items: [{ id: id(), category: '餐饮费', date: day(-5), amount: 860, note: '团队工作餐' }], receipts: [receipt('工作餐发票.jpg')],
    workflow: [{ id: id(), role: 'manager', label: '直属主管', status: 'approved', completedAt: stamp(-4, '11:08') }],
    records: [
      { id: id(), role: 'employee', actor: '相宏伟', action: 'submitted', comment: '发起报销申请', timestamp: stamp(-5, '20:30') },
      { id: id(), role: 'manager', actor: '陈思远', action: 'approved', comment: '同意。', timestamp: stamp(-4, '11:08') },
    ],
  },
  {
    id: 'claim-003', claimNo: 'BX-2026-0809-012', title: '行业峰会参会费用', type: '培训会议', date: day(-8), project: '市场洞察 / CC-4103',
    description: '年度数字化行业峰会门票。', applicant: '相宏伟', department: '商业产品部', createdAt: stamp(-9), updatedAt: stamp(-7), status: 'returned', amount: 2980,
    items: [{ id: id(), category: '会议费', date: day(-8), amount: 2980, note: '参会门票' }], receipts: [receipt('峰会报名凭证.pdf')],
    workflow: [{ id: id(), role: 'manager', label: '直属主管', status: 'returned' }, { id: id(), role: 'finance', label: '财务审核', status: 'waiting' }],
    records: [
      { id: id(), role: 'employee', actor: '相宏伟', action: 'submitted', comment: '发起报销申请', timestamp: stamp(-9, '16:42') },
      { id: id(), role: 'manager', actor: '陈思远', action: 'returned', comment: '请补充会议议程和参会证明。', timestamp: stamp(-7, '10:16') },
    ],
  },
  {
    id: 'claim-004', claimNo: 'BX-2026-0811-009', title: '办公设备采购', type: '办公采购', date: day(0), project: '日常运营 / CC-1001',
    description: '人体工学键盘及笔记本支架。', applicant: '相宏伟', department: '商业产品部', createdAt: stamp(0, '08:42'), updatedAt: stamp(0, '08:42'), status: 'draft', amount: 1298,
    items: [{ id: id(), category: '办公用品', date: day(0), amount: 1298, note: '键盘及支架' }], receipts: [], workflow: [], records: [],
  },
]
