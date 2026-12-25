'use client';

import React, { useState, useEffect } from 'react';
import { Icons } from '../components/Icons';

type TabType = 'overview' | 'customer360' | 'approvals' | 'alerts' | 'complaints' | 'audit' | 'faq_cms';
type StaffRole = 'Operations' | 'Compliance' | 'Support' | 'Admin';

interface Customer {
  id: string;
  name: string;
  cnic: string;
  phone: string;
  email: string;
  status: 'ACTIVE' | 'DORMANT' | 'BLOCKED';
  riskRating: 'LOW' | 'MEDIUM' | 'HIGH';
  kycTier: string;
  accounts: {
    id: string;
    accountNumber: string;
    iban: string;
    type: string;
    balance: number;
    currency: string;
    status: string;
  }[];
  cards: {
    id: string;
    maskedPan: string;
    cardholderName: string;
    type: string;
    scheme: string;
    status: string;
    dailyLimit: number;
  }[];
}

interface ApprovalItem {
  id: string;
  actionType: string;
  targetEntity: string;
  targetId: string;
  makerId: string;
  makerName: string;
  makerRole: string;
  checkerId?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  beforePayload: Record<string, any>;
  afterPayload: Record<string, any>;
  createdAt: string;
  diffSummary: string;
}

interface AlertItem {
  id: string;
  ruleName: string;
  description: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  customerId: string;
  customerName: string;
  amount: number;
  currency: string;
  status: 'NEW' | 'INVESTIGATING' | 'RESOLVED' | 'ESCALATED';
  createdAt: string;
  assignee?: string;
}

interface ComplaintItem {
  id: string;
  ticketNumber: string;
  customerId: string;
  customerName: string;
  category: string;
  subject: string;
  description: string;
  status: 'SUBMITTED' | 'IN_REVIEW' | 'ESCALATED' | 'RESOLVED';
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  createdAt: string;
  slaDueDate: string;
  timeline: { title: string; timestamp: string; actor: string }[];
}

interface AuditLogItem {
  id: string;
  timestamp: string;
  staffId: string;
  staffName: string;
  action: string;
  target: string;
  ipAddress: string;
  details: string;
}

export default function BackOfficePortal() {
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [currentRole, setCurrentRole] = useState<StaffRole>('Operations');
  const [sessionSeconds, setSessionSeconds] = useState(895); // 14m 55s
  const [searchQuery, setSearchQuery] = useState('');
  
  // PII Reveal State
  const [showPiiDialog, setShowPiiDialog] = useState(false);
  const [piiReason, setPiiReason] = useState('');
  const [revealedCustomer, setRevealedCustomer] = useState(false);
  const [revealCountdown, setRevealCountdown] = useState(0);

  // Approval Modal State
  const [selectedApproval, setSelectedApproval] = useState<ApprovalItem | null>(null);
  const [approvalNote, setApprovalNote] = useState('');
  const [decisionError, setDecisionError] = useState<string | null>(null);

  // Seed data
  const [customer, setCustomer] = useState<Customer>({
    id: 'cust-hamza-01',
    name: 'Muhammad Hamza Tariq',
    cnic: '35201-•••••••-9',
    phone: '+92 300 ••• 1234',
    email: 'm.hamza@example.com',
    status: 'ACTIVE',
    riskRating: 'LOW',
    kycTier: 'NADRA Biometric Level 2',
    accounts: [
      {
        id: 'acc-01',
        accountNumber: '••••••••6702',
        iban: 'PK36 SCBL •••• •••• 6702',
        type: 'Apex Checking Account',
        balance: 1849250,
        currency: 'PKR',
        status: 'ACTIVE',
      },
      {
        id: 'acc-02',
        accountNumber: '••••••••9821',
        iban: 'PK12 SCBL •••• •••• 9821',
        type: 'Apex High-Yield Savings',
        balance: 5500000,
        currency: 'PKR',
        status: 'ACTIVE',
      },
    ],
    cards: [
      {
        id: 'crd-01',
        maskedPan: '4829 •••• •••• 4829',
        cardholderName: 'HAMZA TARIQ',
        type: 'Titanium Debit',
        scheme: '1LINK / PayPak',
        status: 'ACTIVE',
        dailyLimit: 250000,
      },
    ],
  });

  const [approvals, setApprovals] = useState<ApprovalItem[]>([
    {
      id: 'appr-01',
      actionType: 'LIMIT_INCREASE',
      targetEntity: 'CUSTOMER_LIMIT',
      targetId: 'cust-hamza-01',
      makerId: 'OP-4921',
      makerName: 'Ahmed Khan',
      makerRole: 'Operations',
      status: 'PENDING',
      diffSummary: 'Daily POS Spending limit increase from Rs 250,000 to Rs 500,000',
      beforePayload: { dailyPosLimit: 250000, bankMax: 500000 },
      afterPayload: { dailyPosLimit: 500000, bankMax: 500000 },
      createdAt: '2026-11-24 18:30:00',
    },
    {
      id: 'appr-02',
      actionType: 'CARD_UNBLOCK',
      targetEntity: 'CARD',
      targetId: 'crd-01',
      makerId: 'SUP-1082',
      makerName: 'Fatima Zahra',
      makerRole: 'Support',
      status: 'PENDING',
      diffSummary: 'Unblock card after customer NADRA biometric verification call',
      beforePayload: { cardStatus: 'SUSPENDED_SUSPICIOUS' },
      afterPayload: { cardStatus: 'ACTIVE' },
      createdAt: '2026-11-24 19:15:00',
    },
  ]);

  const [alerts, setAlerts] = useState<AlertItem[]>([
    {
      id: 'ALT-9081',
      ruleName: 'VELOCITY_COUNT',
      description: 'Multiple Raast outbound transfers to new beneficiary within 10 minutes',
      severity: 'HIGH',
      customerId: 'cust-hamza-01',
      customerName: 'Muhammad Hamza Tariq',
      amount: 450000,
      currency: 'PKR',
      status: 'NEW',
      createdAt: '2026-11-24 20:05:12',
    },
    {
      id: 'ALT-9082',
      ruleName: 'LARGE_SINGLE',
      description: 'Single international bill payment exceeding standard monthly profile',
      severity: 'MEDIUM',
      customerId: 'cust-tahir-04',
      customerName: 'Tahir Mehmood',
      amount: 890000,
      currency: 'PKR',
      status: 'INVESTIGATING',
      assignee: 'Ahmed Khan',
      createdAt: '2026-11-24 17:40:00',
    },
  ]);

  const [complaints, setComplaints] = useState<ComplaintItem[]>([
    {
      id: 'cmp-01',
      ticketNumber: 'CMP-2026-000123',
      customerId: 'cust-hamza-01',
      customerName: 'Muhammad Hamza Tariq',
      category: 'Disputed Transaction',
      subject: 'ATM Cash Retracted but Debited',
      description: 'Attempted to withdraw Rs 25,000 at Gulberg III ATM. Cash dispensing shutter jammed, but SMS debit alert received.',
      status: 'IN_REVIEW',
      priority: 'HIGH',
      createdAt: '2026-11-24 14:00:00',
      slaDueDate: '2026-11-26 14:00:00 (40h remaining)',
      timeline: [
        { title: 'Ticket Lodged via Mobile App', timestamp: '2026-11-24 14:00:00', actor: 'Customer' },
        { title: 'Assigned to ATM Reconciliation Team', timestamp: '2026-11-24 14:30:00', actor: 'Support Bot' },
        { title: 'ATM EJ Log Retrieved for verification', timestamp: '2026-11-24 16:15:00', actor: 'Tariq (ATM Ops)' },
      ],
    },
  ]);

  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([
    {
      id: 'aud-109',
      timestamp: '2026-11-24 21:12:04',
      staffId: 'OP-4921',
      staffName: 'Ahmed Khan',
      action: 'CUSTOMER_SEARCH',
      target: 'CNIC: 35201-1234567-9',
      ipAddress: '10.0.12.44',
      details: 'Searched customer record for verification request',
    },
    {
      id: 'aud-108',
      timestamp: '2026-11-24 19:15:20',
      staffId: 'SUP-1082',
      staffName: 'Fatima Zahra',
      action: 'APPROVAL_CREATED',
      target: 'CARD: crd-01',
      ipAddress: '10.0.12.89',
      details: 'Created approval request to unblock card crd-01',
    },
  ]);

  // Session timer countdown
  useEffect(() => {
    const timer = setInterval(() => {
      setSessionSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // PII reveal countdown
  useEffect(() => {
    if (revealCountdown > 0) {
      const piiTimer = setInterval(() => {
        setRevealCountdown((c) => {
          if (c <= 1) {
            setRevealedCustomer(false);
            return 0;
          }
          return c - 1;
        });
      }, 1000);
      return () => clearInterval(piiTimer);
    }
  }, [revealCountdown]);

  const formatSessionTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleRevealSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!piiReason.trim() || piiReason.trim().length < 5) return;

    setRevealedCustomer(true);
    setRevealCountdown(60);
    setShowPiiDialog(false);

    // Add to audit log
    const newLog: AuditLogItem = {
      id: `aud-${Date.now().toString().slice(-4)}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      staffId: 'OP-4921',
      staffName: 'Ahmed Khan',
      action: 'PII_REVEAL',
      target: customer.id,
      ipAddress: '10.0.12.44',
      details: `Revealed CNIC/Phone for customer ${customer.name}. Reason: ${piiReason}`,
    };
    setAuditLogs([newLog, ...auditLogs]);
    setPiiReason('');
  };

  const handleApproveReject = (approved: boolean) => {
    if (!selectedApproval) return;
    setDecisionError(null);

    // Rule 14: Maker-Checker Constraint (Self-approval prevention)
    if (selectedApproval.makerId === 'OP-4921' && currentRole === 'Operations') {
      setDecisionError('MAKER_CHECKER_VIOLATION: Maker cannot approve their own action. Switch role to Compliance / Checker or assign to another staff member.');
      return;
    }

    const updated = approvals.map((appr) => {
      if (appr.id === selectedApproval.id) {
        return {
          ...appr,
          status: approved ? ('APPROVED' as const) : ('REJECTED' as const),
          checkerId: 'OP-4921',
        };
      }
      return appr;
    });

    setApprovals(updated);

    // Audit log
    const auditEntry: AuditLogItem = {
      id: `aud-${Date.now().toString().slice(-4)}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      staffId: 'OP-4921',
      staffName: 'Ahmed Khan',
      action: approved ? 'APPROVAL_CONFIRMED' : 'APPROVAL_REJECTED',
      target: selectedApproval.id,
      ipAddress: '10.0.12.44',
      details: `${approved ? 'Approved' : 'Rejected'} ${selectedApproval.actionType} for ${selectedApproval.targetId}. Note: ${approvalNote || 'N/A'}`,
    };
    setAuditLogs([auditEntry, ...auditLogs]);

    setSelectedApproval(null);
    setApprovalNote('');
  };

  const handleUpdateAlert = (id: string, newStatus: AlertItem['status']) => {
    setAlerts(alerts.map((a) => (a.id === id ? { ...a, status: newStatus } : a)));
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#080D1A] text-slate-100 font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-[#0d1527] border-r border-slate-800 flex flex-col justify-between shrink-0">
        <div>
          {/* Brand */}
          <div className="h-16 flex items-center px-6 border-b border-slate-800 gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center font-bold text-white shadow-lg shadow-sky-500/20">
              A
            </div>
            <div>
              <span className="font-bold text-base tracking-tight text-white block">APEX BANKING</span>
              <span className="text-[10px] text-sky-400 font-mono tracking-wider">OPS & COMPLIANCE</span>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="p-4 space-y-1">
            <button
              onClick={() => setActiveTab('overview')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'overview'
                  ? 'bg-sky-500/10 text-sky-400 border border-sky-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              <Icons.LayoutDashboard className="w-4 h-4" />
              <span>Operations Overview</span>
            </button>

            <button
              onClick={() => setActiveTab('customer360')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'customer360'
                  ? 'bg-sky-500/10 text-sky-400 border border-sky-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              <Icons.Users className="w-4 h-4" />
              <span>Customer 360</span>
            </button>

            <button
              onClick={() => setActiveTab('approvals')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'approvals'
                  ? 'bg-sky-500/10 text-sky-400 border border-sky-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icons.CheckSquare className="w-4 h-4" />
                <span>Maker-Checker</span>
              </div>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-amber-500/20 text-amber-300 border border-amber-500/30">
                {approvals.filter((a) => a.status === 'PENDING').length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('alerts')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'alerts'
                  ? 'bg-sky-500/10 text-sky-400 border border-sky-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icons.AlertTriangle className="w-4 h-4" />
                <span>AML & Fraud Alerts</span>
              </div>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-rose-500/20 text-rose-300 border border-rose-500/30">
                {alerts.filter((a) => a.status === 'NEW').length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('complaints')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'complaints'
                  ? 'bg-sky-500/10 text-sky-400 border border-sky-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icons.MessageSquare className="w-4 h-4" />
                <span>Support Complaints</span>
              </div>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-sky-500/20 text-sky-300 border border-sky-500/30">
                {complaints.filter((c) => c.status !== 'RESOLVED').length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('audit')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'audit'
                  ? 'bg-sky-500/10 text-sky-400 border border-sky-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              <Icons.FileText className="w-4 h-4" />
              <span>Immutable Audit Log</span>
            </button>

            <button
              onClick={() => setActiveTab('faq_cms')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'faq_cms'
                  ? 'bg-sky-500/10 text-sky-400 border border-sky-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              <Icons.Building className="w-4 h-4" />
              <span>FAQ & Branches CMS</span>
            </button>
          </nav>
        </div>

        {/* System Environment Badge */}
        <div className="p-4 border-t border-slate-800 bg-[#090f1d]">
          <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
            <span>SBP Core Gateway</span>
            <span className="inline-flex items-center gap-1 text-emerald-400 font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              ONLINE
            </span>
          </div>
          <div className="text-[10px] font-mono text-slate-500 leading-relaxed">
            Build: v1.4.2-staging<br />
            Instance: lhr-core-pod-01
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-[#0b1222] border-b border-slate-800 px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
              STAGING ENV
            </span>
            <div className="h-4 w-[1px] bg-slate-700"></div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Icons.Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>Session timeout in:</span>
              <span className="font-mono text-sky-400 font-bold">{formatSessionTime(sessionSeconds)}</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Role Switcher */}
            <div className="flex items-center gap-2 bg-[#121c33] px-3 py-1.5 rounded-lg border border-slate-700">
              <span className="text-[11px] text-slate-400 font-medium">Role:</span>
              <select
                value={currentRole}
                onChange={(e) => setCurrentRole(e.target.value as StaffRole)}
                className="bg-transparent text-xs font-semibold text-sky-300 outline-none cursor-pointer"
              >
                <option value="Operations" className="bg-[#121c33] text-white">Operations (Maker)</option>
                <option value="Compliance" className="bg-[#121c33] text-white">Compliance (Checker)</option>
                <option value="Support" className="bg-[#121c33] text-white">Support Specialist</option>
                <option value="Admin" className="bg-[#121c33] text-white">IT Administrator</option>
              </select>
            </div>

            {/* Staff Profile */}
            <div className="flex items-center gap-3 pl-2 border-l border-slate-800">
              <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center font-bold text-xs text-sky-300 border border-slate-600">
                AK
              </div>
              <div className="text-left">
                <div className="text-xs font-bold text-white">Ahmed Khan</div>
                <div className="text-[10px] text-slate-400 font-mono">ID: OP-4921</div>
              </div>
            </div>
          </div>
        </header>

        {/* Tab Views */}
        <main className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* 1. OVERVIEW VIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl font-bold text-white tracking-tight">Operations Dashboard</h1>
                <p className="text-xs text-slate-400 mt-1">
                  Real-time metrics, pending 4-eyes authorizations, and regulatory compliance flags.
                </p>
              </div>

              {/* Metric Cards */}
              <div className="grid grid-cols-4 gap-4">
                <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4 shadow-sm">
                  <div className="flex items-center justify-between text-slate-400 text-xs">
                    <span>Pending Authorizations</span>
                    <Icons.CheckSquare className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="mt-3 text-2xl font-bold font-mono text-white">
                    {approvals.filter((a) => a.status === 'PENDING').length}
                  </div>
                  <div className="mt-1 text-[11px] text-amber-400">Maker-Checker queue</div>
                </div>

                <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4 shadow-sm">
                  <div className="flex items-center justify-between text-slate-400 text-xs">
                    <span>Active AML Alerts</span>
                    <Icons.AlertTriangle className="w-4 h-4 text-rose-400" />
                  </div>
                  <div className="mt-3 text-2xl font-bold font-mono text-rose-400">
                    {alerts.filter((a) => a.status === 'NEW').length}
                  </div>
                  <div className="mt-1 text-[11px] text-rose-400/80">Velocity & Large single</div>
                </div>

                <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4 shadow-sm">
                  <div className="flex items-center justify-between text-slate-400 text-xs">
                    <span>Open Support Tickets</span>
                    <Icons.MessageSquare className="w-4 h-4 text-sky-400" />
                  </div>
                  <div className="mt-3 text-2xl font-bold font-mono text-white">
                    {complaints.filter((c) => c.status !== 'RESOLVED').length}
                  </div>
                  <div className="mt-1 text-[11px] text-sky-400">All within SBP 7-day SLA</div>
                </div>

                <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4 shadow-sm">
                  <div className="flex items-center justify-between text-slate-400 text-xs">
                    <span>Today Audit Entries</span>
                    <Icons.FileText className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="mt-3 text-2xl font-bold font-mono text-white">
                    {auditLogs.length}
                  </div>
                  <div className="mt-1 text-[11px] text-emerald-400">100% Cryptographically signed</div>
                </div>
              </div>

              {/* Quick Action Tables */}
              <div className="grid grid-cols-2 gap-6">
                {/* Pending Maker-Checker items */}
                <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-bold text-white flex items-center gap-2">
                      <Icons.CheckSquare className="w-4 h-4 text-amber-400" />
                      Pending 4-Eyes Authorizations
                    </h2>
                    <button
                      onClick={() => setActiveTab('approvals')}
                      className="text-xs text-sky-400 hover:text-sky-300 font-medium"
                    >
                      View All
                    </button>
                  </div>
                  <div className="space-y-3">
                    {approvals.map((appr) => (
                      <div
                        key={appr.id}
                        className="p-3 bg-[#131d33] border border-slate-800 rounded-lg flex items-center justify-between"
                      >
                        <div>
                          <div className="text-xs font-semibold text-white">{appr.actionType}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{appr.diffSummary}</div>
                          <div className="text-[10px] text-slate-500 font-mono mt-1">
                            Maker: {appr.makerName} ({appr.makerRole})
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            setSelectedApproval(appr);
                            setActiveTab('approvals');
                          }}
                          className="px-3 py-1.5 rounded bg-sky-500/20 text-sky-300 hover:bg-sky-500/30 text-xs font-semibold"
                        >
                          Review Diff
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* AML & Fraud Alerts */}
                <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-bold text-white flex items-center gap-2">
                      <Icons.AlertTriangle className="w-4 h-4 text-rose-400" />
                      Critical AML & Transaction Alerts
                    </h2>
                    <button
                      onClick={() => setActiveTab('alerts')}
                      className="text-xs text-sky-400 hover:text-sky-300 font-medium"
                    >
                      View All
                    </button>
                  </div>
                  <div className="space-y-3">
                    {alerts.map((alt) => (
                      <div
                        key={alt.id}
                        className="p-3 bg-[#131d33] border border-slate-800 rounded-lg flex items-center justify-between"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-rose-300">{alt.ruleName}</span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
                              {alt.severity}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-1">{alt.description}</div>
                          <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                            Customer: {alt.customerName} • Rs {alt.amount.toLocaleString()}
                          </div>
                        </div>
                        <span className="text-[11px] font-mono px-2 py-1 rounded bg-slate-800 text-slate-300">
                          {alt.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. CUSTOMER 360 VIEW */}
          {activeTab === 'customer360' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-xl font-bold text-white tracking-tight">Customer 360 Inquiry</h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Complete demographic, KYC, deposit account, and payment card profile.
                  </p>
                </div>

                {/* Search Bar */}
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Icons.Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Search CNIC, Phone or Name..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="bg-[#0f172a] border border-slate-700 pl-9 pr-4 py-2 rounded-lg text-xs text-white placeholder-slate-500 w-72 focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
              </div>

              {/* Customer Profile Card */}
              <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-6">
                <div className="flex items-start justify-between pb-6 border-b border-slate-800">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-tr from-sky-600 to-indigo-600 flex items-center justify-center font-bold text-xl text-white shadow-md">
                      MH
                    </div>
                    <div>
                      <div className="flex items-center gap-3">
                        <h2 className="text-lg font-bold text-white">{customer.name}</h2>
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          {customer.status}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-sky-500/20 text-sky-300 border border-sky-500/30">
                          Risk: {customer.riskRating}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 mt-1">
                        Customer ID: <span className="font-mono text-slate-300">{customer.id}</span> • Tier: {customer.kycTier}
                      </div>
                    </div>
                  </div>

                  {/* Audited PII Reveal Button */}
                  <div>
                    {revealedCustomer ? (
                      <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-lg">
                        <Icons.Eye className="w-4 h-4 text-emerald-400" />
                        <span className="text-xs text-emerald-300 font-medium">
                          PII Revealed ({revealCountdown}s)
                        </span>
                      </div>
                    ) : (
                      <button
                        onClick={() => setShowPiiDialog(true)}
                        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-xs font-semibold border border-sky-500/40 transition-colors"
                      >
                        <Icons.Eye className="w-4 h-4" />
                        <span>Reveal Masked PII</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Masked Data Display Grid */}
                <div className="grid grid-cols-4 gap-6 py-6 border-b border-slate-800 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[11px]">Computerized National ID (CNIC)</span>
                    <span className="font-mono text-white font-semibold text-sm mt-1 block">
                      {revealedCustomer ? '35201-1234567-9' : customer.cnic}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[11px]">Registered Mobile Number</span>
                    <span className="font-mono text-white font-semibold text-sm mt-1 block">
                      {revealedCustomer ? '+92 300 1234567' : customer.phone}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[11px]">Primary Email Address</span>
                    <span className="font-mono text-white font-semibold text-sm mt-1 block">
                      {customer.email}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[11px]">Biometric Status</span>
                    <span className="text-emerald-400 font-semibold text-sm mt-1 block flex items-center gap-1.5">
                      <Icons.Check className="w-3.5 h-3.5" />
                      NADRA Verified
                    </span>
                  </div>
                </div>

                {/* Customer Accounts Section */}
                <div className="mt-6">
                  <h3 className="text-sm font-bold text-white mb-3">Deposit Accounts</h3>
                  <div className="grid grid-cols-2 gap-4">
                    {customer.accounts.map((acc) => (
                      <div
                        key={acc.id}
                        className="p-4 bg-[#131d33] border border-slate-800 rounded-xl"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-white">{acc.type}</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                            {acc.status}
                          </span>
                        </div>
                        <div className="mt-2 text-xs font-mono text-slate-400">
                          IBAN: {acc.iban}
                        </div>
                        <div className="mt-3 flex items-baseline justify-between border-t border-slate-800 pt-3">
                          <span className="text-[11px] text-slate-400">Available Balance</span>
                          <span className="text-base font-bold font-mono text-emerald-400">
                            PKR {acc.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Customer Cards Section */}
                <div className="mt-6">
                  <h3 className="text-sm font-bold text-white mb-3">Debit Cards & Spend Limits</h3>
                  <div className="space-y-3">
                    {customer.cards.map((crd) => (
                      <div
                        key={crd.id}
                        className="p-4 bg-[#131d33] border border-slate-800 rounded-xl flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-sky-500/20 flex items-center justify-center text-sky-400">
                            <Icons.CreditCard className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-white">
                              {crd.type} ({crd.scheme})
                            </div>
                            <div className="text-[11px] font-mono text-slate-400">
                              PAN: {crd.maskedPan} • Name: {crd.cardholderName}
                            </div>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-xs text-slate-400">Configured Daily POS Limit</div>
                          <div className="text-sm font-bold font-mono text-sky-400">
                            Rs {crd.dailyLimit.toLocaleString()}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. MAKER-CHECKER APPROVALS VIEW */}
          {activeTab === 'approvals' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl font-bold text-white tracking-tight">Maker-Checker Authorizations</h1>
                <p className="text-xs text-slate-400 mt-1">
                  Enforces SBP 4-eyes principle. Operational actions require approval from a different staff member before execution.
                </p>
              </div>

              {decisionError && (
                <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-300 text-xs flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icons.AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{decisionError}</span>
                  </div>
                  <button onClick={() => setDecisionError(null)} className="text-slate-400 hover:text-white">
                    <Icons.X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Approvals Table */}
              <div className="bg-[#0f172a] border border-slate-800 rounded-xl overflow-hidden">
                <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                  <h2 className="text-xs font-bold text-white uppercase tracking-wider">Pending Authorizations</h2>
                  <span className="text-[11px] text-slate-400">
                    Logged in as: <strong className="text-white">Ahmed Khan (OP-4921)</strong> | Role: <strong className="text-sky-400">{currentRole}</strong>
                  </span>
                </div>

                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-[#0b1222] text-slate-400 text-[11px] uppercase tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Action Type</th>
                      <th className="py-3 px-4">Target Entity</th>
                      <th className="py-3 px-4">Diff Summary</th>
                      <th className="py-3 px-4">Maker</th>
                      <th className="py-3 px-4">Created At</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {approvals.map((appr) => (
                      <tr key={appr.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-white">{appr.actionType}</td>
                        <td className="py-3.5 px-4 font-mono text-sky-400">{appr.targetId}</td>
                        <td className="py-3.5 px-4 max-w-xs truncate text-slate-300">{appr.diffSummary}</td>
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-white">{appr.makerName}</span>
                          <span className="block text-[10px] text-slate-500 font-mono">{appr.makerRole}</span>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-400">{appr.createdAt}</td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              appr.status === 'PENDING'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                : appr.status === 'APPROVED'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            }`}
                          >
                            {appr.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => setSelectedApproval(appr)}
                            className="px-3 py-1.5 rounded bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-xs font-semibold border border-sky-500/40"
                          >
                            Review & Decide
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. AML & TRANSACTION MONITORING ALERTS */}
          {activeTab === 'alerts' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl font-bold text-white tracking-tight">AML & Transaction Monitoring Alerts</h1>
                <p className="text-xs text-slate-400 mt-1">
                  Surveillance rules for unusual velocity, high single amounts, and suspicious counter-parties.
                </p>
              </div>

              <div className="bg-[#0f172a] border border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-[#0b1222] text-slate-400 text-[11px] uppercase tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Alert ID</th>
                      <th className="py-3 px-4">Rule Name</th>
                      <th className="py-3 px-4">Severity</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Description</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {alerts.map((alt) => (
                      <tr key={alt.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-sky-400">{alt.id}</td>
                        <td className="py-3.5 px-4 font-semibold text-white">{alt.ruleName}</td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              alt.severity === 'HIGH'
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            }`}
                          >
                            {alt.severity}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">{alt.customerName}</td>
                        <td className="py-3.5 px-4 font-mono text-emerald-400">Rs {alt.amount.toLocaleString()}</td>
                        <td className="py-3.5 px-4 max-w-xs text-slate-400 truncate">{alt.description}</td>
                        <td className="py-3.5 px-4">
                          <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                            {alt.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-2">
                          {alt.status === 'NEW' && (
                            <button
                              onClick={() => handleUpdateAlert(alt.id, 'INVESTIGATING')}
                              className="px-2.5 py-1 rounded bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 font-semibold text-[11px]"
                            >
                              Investigate
                            </button>
                          )}
                          {alt.status === 'INVESTIGATING' && (
                            <button
                              onClick={() => handleUpdateAlert(alt.id, 'RESOLVED')}
                              className="px-2.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 font-semibold text-[11px]"
                            >
                              Resolve
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 5. SUPPORT COMPLAINTS VIEW */}
          {activeTab === 'complaints' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl font-bold text-white tracking-tight">Customer Complaints & SBP SLA</h1>
                <p className="text-xs text-slate-400 mt-1">
                  Regulatory tracking mandated by State Bank of Pakistan Consumer Protection Framework (CPF).
                </p>
              </div>

              <div className="space-y-4">
                {complaints.map((c) => (
                  <div key={c.id} className="bg-[#0f172a] border border-slate-800 rounded-xl p-5">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-3">
                          <span className="text-base font-bold text-white">{c.ticketNumber}</span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-sky-500/20 text-sky-300 border border-sky-500/30">
                            {c.category}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                            {c.priority} PRIORITY
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-slate-200 mt-1">{c.subject}</h3>
                        <p className="text-xs text-slate-400 mt-2 bg-[#131d33] p-3 rounded-lg border border-slate-800">
                          {c.description}
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="text-[11px] text-slate-400 block">SLA Target Due Date</span>
                        <span className="text-xs font-mono font-bold text-amber-400 mt-0.5 block">
                          {c.slaDueDate}
                        </span>
                      </div>
                    </div>

                    {/* Timeline */}
                    <div className="mt-5 border-t border-slate-800 pt-4">
                      <span className="text-xs font-bold text-slate-300 mb-2 block">Audit Timeline:</span>
                      <div className="space-y-2">
                        {c.timeline.map((item, idx) => (
                          <div key={idx} className="flex items-center text-xs text-slate-400 gap-3">
                            <span className="w-2 h-2 rounded-full bg-sky-400"></span>
                            <span className="font-mono text-slate-500 text-[11px]">{item.timestamp}</span>
                            <span className="text-slate-300 font-medium">{item.title}</span>
                            <span className="text-slate-500">by {item.actor}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. IMMUTABLE AUDIT LOG VIEW */}
          {activeTab === 'audit' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl font-bold text-white tracking-tight">Immutable Compliance Audit Log</h1>
                <p className="text-xs text-slate-400 mt-1">
                  WORM-compliant audit trail recording every staff inquiry, PII access, approval decision, and system modification.
                </p>
              </div>

              <div className="bg-[#0f172a] border border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-[#0b1222] text-slate-400 text-[11px] uppercase tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Timestamp (UTC)</th>
                      <th className="py-3 px-4">Staff Member</th>
                      <th className="py-3 px-4">Action</th>
                      <th className="py-3 px-4">Target Entity</th>
                      <th className="py-3 px-4">IP Address</th>
                      <th className="py-3 px-4">Audit Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 font-mono text-[11px]">
                    {auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-800/30">
                        <td className="py-3 px-4 text-slate-400">{log.timestamp}</td>
                        <td className="py-3 px-4 font-sans font-bold text-white">
                          {log.staffName} <span className="font-mono text-slate-500 font-normal">({log.staffId})</span>
                        </td>
                        <td className="py-3 px-4 text-sky-400 font-bold">{log.action}</td>
                        <td className="py-3 px-4 text-slate-300">{log.target}</td>
                        <td className="py-3 px-4 text-slate-500">{log.ipAddress}</td>
                        <td className="py-3 px-4 font-sans text-slate-300 max-w-md truncate">{log.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 7. FAQ CMS VIEW */}
          {activeTab === 'faq_cms' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-xl font-bold text-white tracking-tight">Content & FAQ Management</h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Manage help center articles and branch/ATM locator directories.
                  </p>
                </div>
                <button className="px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-white text-xs font-semibold shadow-md">
                  Add New FAQ Article
                </button>
              </div>

              <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5">
                <div className="space-y-3">
                  <div className="p-4 bg-[#131d33] border border-slate-800 rounded-lg flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">How do I generate an E-Statement?</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300">PUBLISHED</span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">Category: Accounts & Statements • Views: 1,420</div>
                    </div>
                    <button className="text-xs text-sky-400 hover:text-sky-300 font-medium">Edit Article</button>
                  </div>

                  <div className="p-4 bg-[#131d33] border border-slate-800 rounded-lg flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">What is the Raast instant payment transfer limit?</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300">PUBLISHED</span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">Category: Transfers • Views: 2,890</div>
                    </div>
                    <button className="text-xs text-sky-400 hover:text-sky-300 font-medium">Edit Article</button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* PII REVEAL DIALOG MODAL */}
      {showPiiDialog && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-slate-700 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-400">
                  <Icons.Shield className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-white">Reason for PII Reveal</h3>
              </div>
              <button onClick={() => setShowPiiDialog(false)} className="text-slate-400 hover:text-white">
                <Icons.X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRevealSubmit} className="mt-4 space-y-4">
              <p className="text-xs text-slate-400 leading-relaxed">
                Under SBP Data Protection Regulations and Rule 6, customer CNIC and phone numbers are encrypted. Unmasking is logged immutably in the compliance audit trail.
              </p>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  Business Justification (Mandatory)
                </label>
                <textarea
                  required
                  rows={3}
                  value={piiReason}
                  onChange={(e) => setPiiReason(e.target.value)}
                  placeholder="e.g. Inbound telephone verification for disputed debit card transaction CMP-2026-000123"
                  className="w-full bg-[#131d33] border border-slate-700 rounded-lg p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPiiDialog(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-white text-xs font-semibold shadow-md"
                >
                  Confirm & Reveal (60s)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MAKER-CHECKER DECISION MODAL */}
      {selectedApproval && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-slate-700 rounded-2xl w-full max-w-lg p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-sky-500/20 flex items-center justify-center text-sky-400">
                  <Icons.CheckSquare className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Maker-Checker Authorization</h3>
                  <span className="text-[10px] text-slate-400 font-mono">{selectedApproval.id}</span>
                </div>
              </div>
              <button onClick={() => setSelectedApproval(null)} className="text-slate-400 hover:text-white">
                <Icons.X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="bg-[#131d33] p-3.5 rounded-xl border border-slate-800">
                <span className="text-[11px] text-slate-400 block">Proposed Action:</span>
                <span className="text-xs font-bold text-white block mt-0.5">{selectedApproval.diffSummary}</span>
                <div className="mt-2 text-[10px] text-slate-500 font-mono">
                  Requested by: {selectedApproval.makerName} ({selectedApproval.makerRole}) • {selectedApproval.createdAt}
                </div>
              </div>

              {/* Side-by-side Before/After Payload Diff */}
              <div>
                <span className="text-xs font-semibold text-slate-300 block mb-2">State Diff:</span>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-rose-500/10 border border-rose-500/30 rounded-lg p-3">
                    <span className="text-[10px] font-bold text-rose-300 uppercase tracking-wider block mb-1">Before State</span>
                    <pre className="text-[11px] font-mono text-rose-200 whitespace-pre-wrap">
                      {JSON.stringify(selectedApproval.beforePayload, null, 2)}
                    </pre>
                  </div>

                  <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-3">
                    <span className="text-[10px] font-bold text-emerald-300 uppercase tracking-wider block mb-1">Proposed After State</span>
                    <pre className="text-[11px] font-mono text-emerald-200 whitespace-pre-wrap">
                      {JSON.stringify(selectedApproval.afterPayload, null, 2)}
                    </pre>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  Decision Notes / Reason
                </label>
                <input
                  type="text"
                  value={approvalNote}
                  onChange={(e) => setApprovalNote(e.target.value)}
                  placeholder="e.g. Approved per customer tier verification"
                  className="w-full bg-[#131d33] border border-slate-700 rounded-lg p-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
                />
              </div>

              {selectedApproval.status === 'PENDING' ? (
                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => handleApproveReject(false)}
                    className="px-4 py-2 rounded-lg bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 text-xs font-semibold border border-rose-500/40"
                  >
                    Reject Request
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApproveReject(true)}
                    className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-semibold shadow-md"
                  >
                    Authorize Action
                  </button>
                </div>
              ) : (
                <div className="text-center py-2 text-xs text-slate-400">
                  This request has already been finalized ({selectedApproval.status}).
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
