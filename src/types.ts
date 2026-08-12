export type UserRole = 'employee' | 'manager' | 'finance' | 'director'
export type ClaimStatus = 'draft' | 'pending' | 'returned' | 'approved' | 'rejected'
export type NodeStatus = 'waiting' | 'active' | 'approved' | 'returned' | 'rejected'

export interface ExpenseItem {
  id: string
  category: string
  date: string
  amount: number
  note: string
}

export interface Receipt {
  id: string
  name: string
  type: string
  size: number
  url?: string
  missing?: boolean
}

export interface WorkflowNode {
  id: string
  role: Exclude<UserRole, 'employee'>
  label: string
  status: NodeStatus
  completedAt?: string
}

export interface ApprovalRecord {
  id: string
  role: UserRole
  actor: string
  action: 'submitted' | 'approved' | 'returned' | 'rejected' | 'resubmitted'
  comment: string
  timestamp: string
}

export interface ExpenseClaim {
  id: string
  claimNo: string
  title: string
  type: string
  date: string
  project: string
  description: string
  applicant: string
  department: string
  createdAt: string
  updatedAt: string
  status: ClaimStatus
  amount: number
  items: ExpenseItem[]
  receipts: Receipt[]
  workflow: WorkflowNode[]
  records: ApprovalRecord[]
}
