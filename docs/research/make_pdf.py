import sys
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer, Table,
                                TableStyle, PageBreak, KeepTogether)

OUT = sys.argv[1]
NAVY = colors.HexColor("#0B2545")
TEAL = colors.HexColor("#13837A")
LIGHT = colors.HexColor("#EEF4F8")
GRID = colors.HexColor("#C9D6E2")

ss = getSampleStyleSheet()
H0 = ParagraphStyle("H0", parent=ss["Title"], textColor=NAVY, fontSize=24, leading=29, spaceAfter=6)
SUB = ParagraphStyle("SUB", parent=ss["Normal"], textColor=colors.HexColor("#4A5A6A"), fontSize=11, leading=15)
H1 = ParagraphStyle("H1", parent=ss["Heading1"], textColor=NAVY, fontSize=17, leading=21, spaceBefore=6, spaceAfter=8)
H2 = ParagraphStyle("H2", parent=ss["Heading2"], textColor=TEAL, fontSize=13, leading=16, spaceBefore=10, spaceAfter=4)
P = ParagraphStyle("P", parent=ss["Normal"], fontSize=9.6, leading=13.5, spaceAfter=4)
CELL = ParagraphStyle("CELL", parent=P, fontSize=8.6, leading=11.5, spaceAfter=0)
CELLB = ParagraphStyle("CELLB", parent=CELL, fontName="Helvetica-Bold", textColor=colors.white)
NOTE = ParagraphStyle("NOTE", parent=P, fontSize=8.4, leading=11.5, textColor=colors.HexColor("#5A6A7A"))


def bullets(items):
    return [Paragraph("&bull;&nbsp; " + i, P) for i in items]


def table(rows, widths, header=True):
    data = []
    for r_i, row in enumerate(rows):
        st = CELLB if (header and r_i == 0) else CELL
        data.append([Paragraph(c, st) for c in row])
    t = Table(data, colWidths=widths, repeatRows=1 if header else 0)
    style = [
        ("GRID", (0, 0), (-1, -1), 0.4, GRID),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 5), ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 4), ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]
    if header:
        style.append(("BACKGROUND", (0, 0), (-1, 0), NAVY))
    for i in range(1 if header else 0, len(rows)):
        if i % 2 == 0:
            style.append(("BACKGROUND", (0, i), (-1, i), LIGHT))
    t.setStyle(TableStyle(style))
    return t


def app_block(name, owner, why, features):
    out = [Paragraph(name, H2), Paragraph(f"<i>{owner}</i> &mdash; {why}", P)]
    rows = [["Area", "Key features"]] + features
    out.append(table(rows, [36 * mm, 138 * mm]))
    out.append(Spacer(1, 6))
    return out


def footer(c, d):
    c.saveState()
    c.setFont("Helvetica", 7.5)
    c.setFillColor(colors.HexColor("#7A8A9A"))
    c.drawString(18 * mm, 10 * mm, "Banking Apps Feature Research - PK / UK / USA")
    c.drawRightString(A4[0] - 18 * mm, 10 * mm, f"Page {d.page}")
    c.restoreState()


story = []
story += [Spacer(1, 30 * mm),
          Paragraph("Banking Apps Feature Research", H0),
          Paragraph("Top 3 mobile banking apps in Pakistan, United Kingdom and United States &mdash; "
                    "what they offer, and the feature list a new full-featured banking app should cover.", SUB),
          Spacer(1, 6),
          Paragraph("Prepared: 17 November 2026", SUB),
          Spacer(1, 14)]

story.append(Paragraph("Summary", H1))
story.append(table([
    ["Country", "Top 3 apps", "Notable runners-up"],
    ["Pakistan", "HBL Mobile, Meezan Bank App, UBL Digital",
     "MCB Live, Bank Alfalah Alfa, Easypaisa &amp; JazzCash (wallets / digital banks)"],
    ["United Kingdom", "Monzo, Revolut, Starling Bank",
     "Barclays, Lloyds, HSBC UK, Chase UK"],
    ["United States", "Chase Mobile, Bank of America, Capital One",
     "Chime, Wells Fargo, SoFi, Cash App"],
], [30 * mm, 70 * mm, 74 * mm]))
story.append(Spacer(1, 6))
story.append(Paragraph(
    "How \"top\" was judged: size of active user base, app-store ratings and how often "
    "each app shows up in industry rankings. This is based on research up to mid-2026; "
    "exact rankings and individual features change often, so check each app's latest "
    "release notes before using this for anything that depends on exact details.", NOTE))

story.append(Paragraph("Patterns across all nine apps", H2))
story += bullets([
    "<b>Instant payments are table stakes:</b> Raast (PK), Faster Payments (UK), Zelle / RTP / FedNow (US).",
    "<b>Card control in the app:</b> freeze / unfreeze, set limits, block online or international use, and instant virtual cards.",
    "<b>Biometric login and device binding</b> everywhere, plus in-app approval of risky actions instead of SMS-only OTP.",
    "<b>Money insights:</b> automatic spend categories, budgets and savings goals. This is how the UK neobanks stand out.",
    "<b>Investing and lending in the same app:</b> mutual funds (PK), stocks, crypto and savings (UK), brokerage and credit score (US).",
    "<b>AI assistants</b> such as Bank of America's Erica and Capital One's Eno, and in-app chat support.",
])

story.append(PageBreak())
story.append(Paragraph("1. Pakistan", H1))
story += app_block("HBL Mobile", "Habib Bank Limited",
    "the largest bank in Pakistan with one of the largest mobile banking user bases.", [
    ["Onboarding", "Digital account opening with NADRA biometric / Verisys checks; Roshan Digital Account for overseas Pakistanis"],
    ["Payments", "Raast ID (mobile-number) transfers, IBFT through 1LINK, Raast QR / merchant QR payments, request money"],
    ["Bills &amp; top-ups", "Utility bills (electricity, gas, water), mobile top-up, internet, education fees, government challans / taxes, credit card bills"],
    ["Cards", "Debit card activation, PIN generation, freeze / unfreeze, international usage toggle, virtual debit card"],
    ["Wealth", "Mutual fund investments, term deposits"],
    ["Self-service", "e-statements, cheque book request, cheque status, positive-pay cheque confirmation, limit management"],
    ["Security", "Biometric login, device registration, transaction OTP, beneficiary cooling-off period"],
])
story += app_block("Meezan Bank Mobile App", "Meezan Bank",
    "Pakistan's largest Islamic bank; very highly rated, strong for Shariah-compliant products.", [
    ["Onboarding", "Digital account opening, Roshan Digital Account, Asaan (low-KYC) accounts"],
    ["Payments", "Raast transfers, IBFT, QR payments, scheduled / standing payments"],
    ["Bills &amp; top-ups", "Broad biller list, mobile top-up, donations and Zakat-related payments"],
    ["Cards", "Debit card controls, card limits, virtual card"],
    ["Islamic products", "Shariah-compliant savings and term deposits, Al Meezan mutual funds, Islamic car / home financing information"],
    ["Cash", "Cardless cash withdrawal at ATMs"],
    ["Security", "Biometric login, device binding, Raast-specific limits and OTP"],
])
story += app_block("UBL Digital", "United Bank Limited",
    "large retail base; known for a modern UI and lifestyle features.", [
    ["Onboarding", "Digital account opening, Roshan Digital Account"],
    ["Payments", "Raast, IBFT, QR payments, beneficiary management"],
    ["Bills &amp; top-ups", "Utilities, mobile top-up, education, government payments, insurance premiums"],
    ["Cards", "Virtual card, card controls, credit card bill payments"],
    ["Wealth &amp; lifestyle", "Investments (UBL Funds), deals and discounts, insurance"],
    ["Cash", "Cardless withdrawal"],
    ["Security", "Biometric login, device binding, OTP"],
])
story.append(Paragraph(
    "<b>Pakistan context:</b> payments run on <b>Raast</b> (SBP instant payments) and <b>1LINK</b> (IBFT / ATM switch); "
    "identity is checked through <b>NADRA</b>. SBP has also licensed digital banks such as Easypaisa, Raqami and Hugo.", P))

story.append(PageBreak())
story.append(Paragraph("2. United Kingdom", H1))
story += app_block("Monzo", "Monzo Bank (digital-only)",
    "one of the most loved UK banking apps and the benchmark for UX.", [
    ["Onboarding", "Fully in-app: ID document scan plus selfie video, account in minutes"],
    ["Payments", "Faster Payments, Confirmation of Payee, split bills, payment links, Monzo-to-Monzo instant transfers"],
    ["Budgeting", "Real-time notifications, auto spend categories, monthly budgets, Pots (sub-accounts), round-ups, salary sorter"],
    ["Get Paid Early", "Salary available one day early"],
    ["Cards", "Freeze, gambling block, online / contactless toggles, virtual cards, PIN reveal"],
    ["Credit", "Overdrafts, loans, Monzo Flex (buy now, pay later), credit score tracking"],
    ["Other", "Joint accounts, under-16 accounts, investments and pensions, open-banking view of other banks, 24/7 in-app chat"],
])
story += app_block("Revolut", "Revolut (UK banking licence)",
    "a \"super-app\" with a huge user base, strongest for travel and multi-currency use.", [
    ["Multi-currency", "Hold and exchange 30+ currencies at interbank-style rates, local account details in several currencies"],
    ["Payments", "Instant transfers, international transfers, payment requests, Revolut-to-Revolut by phone or username"],
    ["Wealth", "Stocks, ETFs, crypto, commodities, savings vaults with daily interest"],
    ["Cards", "Disposable virtual cards, merchant-level controls, location-based security"],
    ["Lifestyle", "Travel booking, insurance, subscriptions (Premium / Metal tiers), cashback"],
    ["Budgeting", "Analytics, budgets, scheduled payments, bill splitting"],
    ["Business", "Revolut Business accounts in the same ecosystem"],
])
story += app_block("Starling Bank", "Starling Bank (digital-only)",
    "award-winning, strong for personal and business accounts.", [
    ["Onboarding", "Fast in-app sign-up with ID plus video selfie"],
    ["Spaces", "Savings goals / sub-accounts, round-ups, bills manager (a separate space for bills)"],
    ["Payments", "Faster Payments, international transfers, Settle Up (bill splitting), cheque imaging (deposit by photo)"],
    ["Cards", "Freeze, granular toggles, virtual cards, Connected Card (a card for a trusted helper)"],
    ["Insights", "Spending insights, real-time notifications, Marketplace (connect third-party financial services)"],
    ["Other", "Joint accounts, teen accounts, business banking, 24/7 support"],
])

story.append(PageBreak())
story.append(Paragraph("3. United States", H1))
story += app_block("Chase Mobile", "JPMorgan Chase",
    "the largest US bank and one of the most used financial apps in the country.", [
    ["Payments", "Zelle, bill pay, wires, scheduled payments"],
    ["Deposits", "Mobile check deposit by camera"],
    ["Credit", "Credit Journey (free credit score and monitoring), credit card management, rewards and Chase Offers"],
    ["Investing", "J.P. Morgan Self-Directed Investing in the same app"],
    ["Cards", "Lock / unlock, replace, travel notice, account alerts"],
    ["Insights", "Snapshot spending analytics, budgets, Autosave"],
    ["Security", "Biometrics, push-based authorisation, fraud alerts"],
])
story += app_block("Bank of America", "Bank of America",
    "very high digital engagement, best known for its <b>Erica</b> AI assistant.", [
    ["AI assistant", "Erica: answers questions, flags duplicate charges, recurring bills and low balances, gives proactive insights"],
    ["Payments", "Zelle, bill pay, transfers"],
    ["Deposits", "Mobile check deposit"],
    ["Rewards", "BankAmeriDeals cashback, Preferred Rewards"],
    ["Credit", "FICO score in the app, credit card controls"],
    ["Investing", "Merrill integration in one app"],
    ["Security", "Lock card, Security Center, digital wallet tokens, alerts"],
])
story += app_block("Capital One", "Capital One",
    "consistently top-rated for UX; strong in credit cards plus 360 banking.", [
    ["AI assistant", "Eno: virtual card numbers per merchant, unusual-charge alerts, chat"],
    ["Credit", "CreditWise (free credit score, dark-web alerts), credit card management, pre-approval"],
    ["Payments", "Zelle, bill pay, transfers"],
    ["Deposits", "Mobile check deposit, early paycheck"],
    ["Cards", "Lock / unlock, virtual cards, subscription tracking and cancelling"],
    ["Savings", "360 Performance Savings, automatic savings plans"],
    ["Security", "Biometrics, purchase notifications, two-step verification"],
])
story.append(Paragraph(
    "<b>Notable US neobank:</b> Chime (fee-free banking, getting paid up to 2 days early, SpotMe "
    "overdraft protection, credit builder card). In the US, most fintechs work through a partner bank "
    "using banking-as-a-service (BaaS) rather than holding their own charter.", P))

story.append(PageBreak())
story.append(Paragraph("4. Recommended feature list for your app", H1))
story.append(Paragraph(
    "This is the combined feature set from the nine apps, split into phases so that a first "
    "version (MVP) can ship while the bigger items wait.", P))
story.append(table([
    ["Module", "Phase 1 - MVP", "Phase 2", "Phase 3"],
    ["Onboarding / KYC", "Sign-up, OTP, CNIC / ID plus selfie (liveness), NADRA Verisys, device binding",
     "Video KYC, Roshan Digital-style overseas onboarding", "Low-KYC (Asaan) tiers, business onboarding"],
    ["Auth &amp; security", "PIN plus biometric login, session timeout, root / jailbreak detection",
     "In-app approval of risky actions, trusted devices list", "Behavioural biometrics, risk-based authentication"],
    ["Accounts", "Balance, transaction history, search, e-statements (PDF)",
     "Multiple accounts, sub-accounts / Pots / Spaces", "Joint, teen / kids, multi-currency accounts"],
    ["Transfers", "Own-account, intra-bank, IBFT / Raast, beneficiary management, receipts",
     "Scheduled and recurring payments, request money, QR", "International remittance, split bills"],
    ["Bills &amp; top-up", "Utility bills, mobile top-up", "Bill reminders, auto-pay, tax / challan payments", "Subscription manager"],
    ["Cards", "View card, freeze / unfreeze, change PIN, limits",
     "Virtual cards, online / international toggles", "Merchant-level controls, disposable cards"],
    ["Insights", "Spend categories, monthly summary", "Budgets, savings goals, round-ups", "AI assistant (Erica / Eno style)"],
    ["Lending &amp; wealth", "-", "Term deposits, mutual funds", "Personal loans, BNPL, credit score, stocks"],
    ["Support", "FAQ, complaint ticket, branch / ATM locator", "In-app chat", "24/7 AI chat plus human hand-off"],
    ["Notifications", "Push plus SMS for every transaction", "Configurable alerts", "Smart / proactive insights"],
    ["Admin / back-office", "Customer lookup, audit log, transaction monitoring",
     "Case management for fraud / AML", "Rules engine, reporting for regulators"],
], [28 * mm, 50 * mm, 48 * mm, 48 * mm]))
story.append(Spacer(1, 8))
story.append(Paragraph("Compliance you cannot skip", H2))
story += bullets([
    "<b>Pakistan:</b> SBP licence (digital bank / EMI), or partner with a licensed bank. Raast and 1LINK access go through that licence. "
    "Follow SBP's AML/CFT rules, its cloud-outsourcing and data-residency rules, and the PSO/PSP regulations.",
    "<b>UK:</b> an FCA / PRA licence, or an EMI / BaaS partner. Strong Customer Authentication (PSD2), Consumer Duty, "
    "Confirmation of Payee, and the PSR rules on reimbursing APP scam victims.",
    "<b>USA:</b> partner bank / BaaS, BSA/AML, KYC under the CIP rule, Reg E (electronic transfers), GLBA (privacy), and state licensing for money transmission.",
    "<b>Everywhere:</b> PCI-DSS if you touch card data, OWASP MASVS for mobile app security, encryption in transit and at rest, and immutable audit logs.",
])

from reportlab.platypus import Preformatted
sys.path.insert(0, __import__("os").path.dirname(__file__))
from features_data import MODULES

MONO = ParagraphStyle("MONO", parent=P, fontName="Courier", fontSize=7.6, leading=9.6,
                      backColor=LIGHT, borderPadding=6, spaceBefore=4, spaceAfter=10)

story.append(PageBreak())
story.append(Paragraph("5. Reference architecture", H1))
story.append(Paragraph(
    "Design approach: a <b>modular monolith</b> in NestJS, built on one PostgreSQL ledger as the "
    "source of truth. Each module (Auth, KYC, Ledger, Payments, Cards and so on) owns its own tables and talks to other "
    "modules through interfaces and events, so it can be split into its own service later without a rewrite.", P))
story.append(Preformatted(
"""  React Native app (Expo)            Admin web (Next.js)
   |  HTTPS + SSL pinning + JWT       |  SSO + RBAC + IP allowlist
   v                                  v
 +-----------------  API Gateway / WAF / rate limit  -----------------+
 |                   NestJS modular monolith                          |
 |  Auth  Device  KYC  Accounts  LEDGER  Payments  Cards  Bills       |
 |  Limits  Challenge  Insights  Notifications  Support  Admin        |
 +-----+---------------+-----------------+---------------+------------+
       |               |                 |               |
  PostgreSQL       Redis            BullMQ workers   Outbox -> events
  (ledger, all     (OTP, sessions,  (SMS, PDFs,      (Insights, Notify,
   core data)       cache, limits)   schedules)       later Kafka)
       |                                                 |
  S3 (KYC docs,                          Python risk/ML service (Phase 3)
  statements)
       |
  External adapters: NADRA | KYC vendor | Raast/1LINK via partner bank
                     Card issuer | Bill aggregator | SMS | FCM/APNs""", MONO))

story.append(Paragraph("Core stack and why", H2))
story.append(table([
    ["Layer", "Choice", "Reason"],
    ["Mobile", "React Native + Expo + TypeScript + Expo Router",
     "One codebase for iOS and Android, native modules through dev builds, and EAS for builds and updates"],
    ["UI", "NativeWind + react-native-reusables, Reanimated, FlashList, victory-native",
     "A custom branded design system with fast lists and animations"],
    ["Server state", "TanStack Query + axios + OpenAPI client generated by orval",
     "Caching, retries and pagination, with types generated from the backend so they stay in sync"],
    ["Client state", "Zustand",
     "Very little boilerplate; only session and UI state live here"],
    ["Backend", "NestJS (Node.js, TypeScript)",
     "Same language as the app, a clear module and DI structure, guards for auth, mature libraries"],
    ["Main DB", "PostgreSQL 16+",
     "ACID transactions, NUMERIC for money, row locks, JSONB, PostGIS and pgvector extensions"],
    ["Cache / ephemeral", "Redis", "OTP, sessions, rate limits, card-control cache"],
    ["Jobs", "BullMQ (on Redis)", "Retries and schedules for SMS, PDFs and recurring payments"],
    ["Events", "Outbox table now; Kafka in Phase 3", "Reliable events without running Kafka on day 1"],
    ["Files", "S3 + KMS", "Encrypted KYC images and statements"],
    ["ML / risk", "Python FastAPI service (Phase 3)", "The ML tools are in Python, and the model scales on its own"],
], [26 * mm, 58 * mm, 90 * mm]))

story.append(Paragraph("Rules that apply to every money movement", H2))
story += bullets([
    "<b>Double-entry ledger:</b> every journal entry's postings must add up to zero. A balance is never just a number that gets edited.",
    "<b>Idempotency key</b> on every write request (UNIQUE in the database), so a retry or a double tap cannot pay twice.",
    "<b>Transactional outbox:</b> the business change and the event are written in one database transaction, and a worker then publishes the event.",
    "<b>State machines</b> for payments, KYC and challenges. Only allowed transitions can happen, and each one is logged.",
    "<b>Money as NUMERIC(19,4) plus a currency code</b>, never float. On the app side, use integer minor units or a decimal library (dinero.js).",
])

for m_i, (module, feats) in enumerate(MODULES):
    if m_i > 0:
        story.append(PageBreak())
    else:
        story.append(Spacer(1, 10))
        story.append(Paragraph("6. Feature-by-feature implementation guide", H1))
        story.append(Paragraph(
            "For every feature in the phase list: what it is for, which apps already have it, how it works step by step, "
            "and what to use in React Native, the backend and the database, with the reason for each choice.", P))
    story.append(Paragraph(f"6.{m_i + 1} {module}", H1))
    for phase, name, purpose, apps, how, fe, be, db in feats:
        rows = [
            ["Purpose", purpose],
            ["Found in", apps],
            ["How it works", how],
            ["Frontend (RN)", fe],
            ["Backend + why", be],
            ["Database + why", db],
        ]
        data = [[Paragraph(f"<b>{k}</b>", CELL), Paragraph(v, CELL)] for k, v in rows]
        t = Table(data, colWidths=[30 * mm, 144 * mm])
        t.setStyle(TableStyle([
            ("GRID", (0, 0), (-1, -1), 0.4, GRID),
            ("BACKGROUND", (0, 0), (0, -1), LIGHT),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("LEFTPADDING", (0, 0), (-1, -1), 5), ("RIGHTPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 3), ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
        ]))
        badge = {"1": "#13837A", "2": "#C27C0E", "3": "#7B3FA0"}[phase]
        story.append(KeepTogether([
            Paragraph(f'<font color="{badge}"><b>[Phase {phase}]</b></font>&nbsp; {name}', H2), t]))
        story.append(Spacer(1, 4))

from extra_sections import build_extra
story += build_extra(dict(P=P, H1=H1, H2=H2, NOTE=NOTE, MONO=MONO, table=table, bullets=bullets))

from md_sections import build_md_sections
story += build_md_sections(dict(P=P, H1=H1, H2=H2, NOTE=NOTE, MONO=MONO, table=table, bullets=bullets))

doc = SimpleDocTemplate(OUT, pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm,
                        topMargin=16 * mm, bottomMargin=16 * mm,
                        title="Banking Apps Feature Research", author="Research")
doc.build(story, onFirstPage=footer, onLaterPages=footer)
print("ok", OUT)
