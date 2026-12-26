// Plain-language rule titles and "why it triggered an alert" explanations for all 41 active rules.
// Translated into easy-to-understand Lao via src/i18n/locales/translations.properties.

export type RulePlainExplanation = {
  title: string;
  why: string;
};

export const RULE_PLAIN_EXPLANATIONS: Record<string, RulePlainExplanation> = {
  R001: {
    title: "Rule R001: Destination account matches authorized restriction list",
    why: "Rule R001 why: The recipient account matches an active authorized restriction entry managed in the Web Portal.",
  },
  R002: {
    title: "Rule R002: Unusually frequent transfers within 1 minute",
    why: "Rule R002 why: The sender made 8 to 15 or more transfers within 1 minute, indicating possible bot automation or account takeover.",
  },
  R003: {
    title: "Rule R003: Large transfer to a first-time recipient",
    why: "Rule R003 why: High-value transfer sent to a recipient account never paid by this sender in the 21-day baseline.",
  },
  R004: {
    title: "Rule R004: Receiver paid by many distinct P2P senders in 60 minutes",
    why: "Rule R004 why: 15 or more different individuals transferred funds into this same recipient account within 60 minutes (mule collection pattern).",
  },
  R005: {
    title: "Rule R005: Transfer amount far above sender usual history",
    why: "Rule R005 why: Transfer amount is at least 20 times higher than this sender normal 21-day median and at least 100M LAK.",
  },
  R006: {
    title: "Rule R006: Rapid cash-out within 15 minutes of receiving funds",
    why: "Rule R006 why: Account received at least 100M LAK and immediately transferred out 85% or more within 15 minutes (pass-through mule behavior).",
  },
  R007: {
    title: "Rule R007: Transfer frequency spike compared to sender history",
    why: "Rule R007 why: Sender made 20 or more transfers in 60 minutes, at least 15 times higher than their normal daily activity.",
  },
  R008: {
    title: "Rule R008: Direct money-flow connection to a flagged fraud network",
    why: "Rule R008 why: Cross-bank graph propagation found a direct 1-hop transfer link between this account and a restricted or flagged risk seed.",
  },
  R009: {
    title: "Rule R009: Source account matches authorized restriction list",
    why: "Rule R009 why: The sender account matches an active authorized restriction entry managed in the Web Portal.",
  },
  R010: {
    title: "Rule R010: Account matches active watchlist",
    why: "Rule R010 why: The sender or recipient account is on the active Portal watchlist and combined with another risk signal.",
  },
  R014: {
    title: "Rule R014: High-frequency transfer burst within 5 minutes",
    why: "Rule R014 why: The sender executed 20 or more transfers continuously within just 5 minutes.",
  },
  R015: {
    title: "Rule R015: Rapid transfers to many different recipients in 5 minutes",
    why: "Rule R015 why: One sender distributed funds to 5 or more P2P accounts (or 15 total accounts) within 5 minutes.",
  },
  R016: {
    title: "Rule R016: Excessive account lookup inquiries in 5 minutes",
    why: "Rule R016 why: 120 to 300 or more account lookup inquiries within 5 minutes, indicating automated account probing.",
  },
  R017: {
    title: "Rule R017: Legally blocked account or repeated security failures",
    why: "Rule R017 why: Account returned legally blocked status or triggered repeated security rejection errors within 5 minutes.",
  },
  R018: {
    title: "Rule R018: Robotic fixed-interval transfer timing",
    why: "Rule R018 why: 10 or more consecutive transfers in 10 minutes with near-identical timing intervals (within 1 second), typical of automated scripts.",
  },
  R019: {
    title: "Rule R019: Very high cumulative transfer total in 5 minutes",
    why: "Rule R019 why: Total outgoing transfers from this sender reached 2,000M LAK or more within 5 minutes.",
  },
  R020: {
    title: "Rule R020: Multiple concurrent overlapping payment requests",
    why: "Rule R020 why: Sender submitted 3 or more simultaneous transfer requests before previous responses completed.",
  },
  R021: {
    title: "Rule R021: Near-total outflow of received funds within 60 minutes",
    why: "Rule R021 why: Account received 100M LAK or more across multiple inflows and drained 85% or more out within 60 minutes.",
  },
  R022: {
    title: "Rule R022: P2P inflows from 3 or more member banks in 60 minutes",
    why: "Rule R022 why: Recipient received P2P transfers from 3 or more different banks within 60 minutes (cross-bank mule aggregation).",
  },
  R023: {
    title: "Rule R023: Many incoming transfers consolidated into one large payout",
    why: "Rule R023 why: Funds collected from 5 or more senders in 60 minutes were swept out in a single large transfer of at least 50M LAK.",
  },
  R024: {
    title: "Rule R024: Large inflow split out to many recipients in 60 minutes",
    why: "Rule R024 why: Account received at least 50M LAK and rapidly split 80% or more across 5 or more different recipients within 60 minutes.",
  },
  R025: {
    title: "Rule R025: Surge of first-time P2P senders into one account",
    why: "Rule R025 why: Recipient was paid by 8 or more P2P senders in 60 minutes where at least 80% had never paid this account before.",
  },
  R026: {
    title: "Rule R026: Repeated rapid money-turnover cycles within 24 hours",
    why: "Rule R026 why: Account repeated high-inflow and rapid-drain cycles 3 or more separate times within 24 hours.",
  },
  R027: {
    title: "Rule R027: Dormant account suddenly reactivated with high value",
    why: "Rule R027 why: Account had no activity for 14 or more days and suddenly moved 50M LAK or more.",
  },
  R028: {
    title: "Rule R028: Sudden spike in incoming funds compared to account history",
    why: "Rule R028 why: Account received 100M LAK or more in 60 minutes, at least 20 times higher than its usual incoming amount.",
  },
  R029: {
    title: "Rule R029: Late-night high-value transfer (00:00–05:00)",
    why: "Rule R029 why: High-value transfer (100M+ LAK, 100k+ THB, or 5k+ USD) executed during high-risk off-hours between midnight and 05:00.",
  },
  R032: {
    title: "Rule R032: Sudden high-value transfer in an unused foreign currency",
    why: "Rule R032 why: Sender who previously used one currency suddenly sent a high-value transfer in THB, USD, or CNY.",
  },
  R033: {
    title: "Rule R033: Transfers to 10 or more brand-new P2P recipients in 60 minutes",
    why: "Rule R033 why: Sender paid 10 or more unseen individual recipients within 60 minutes.",
  },
  R034: {
    title: "Rule R034: Receive-only account suddenly sending large funds out",
    why: "Rule R034 why: Account that previously only received funds suddenly initiated an outgoing transfer of 50M LAK or more.",
  },
  R036: {
    title: "Rule R036: Repeated identical transfer amounts within 10 minutes",
    why: "Rule R036 why: Sender made 4 or more transfers of the exact same amount (5M+ LAK each) within 10 minutes (limit-splitting pattern).",
  },
  R037: {
    title: "Rule R037: Coordinated similar amounts from multiple senders",
    why: "Rule R037 why: 5 or more different senders transferred nearly identical amounts (5M+ LAK within 5%) to the same recipient in 60 minutes.",
  },
  R038: {
    title: "Rule R038: Small test transfer followed by a very large transfer",
    why: "Rule R038 why: Sender sent a tiny probe transfer (20,000 LAK or less) and followed up within 30 minutes with 100M LAK or more to the same recipient.",
  },
  R039: {
    title: "Rule R039: Rapid splitting of large funds across 3 or more banks",
    why: "Rule R039 why: Sender split 100M LAK or more across at least 3 different destination banks within 15 minutes.",
  },
  R040: {
    title: "Rule R040: Multi-bank fund splitting repeated across multiple days",
    why: "Rule R040 why: Cross-bank fund splitting (R039) was repeated on 3 or more separate days within a 7-day window.",
  },
  R041: {
    title: "Rule R041: Circular money loop returning to the starting account",
    why: "Rule R041 why: Funds (5M+ LAK) moved around 2 or 3 accounts and looped back to the original account within 4 hours.",
  },
  R042: {
    title: "Rule R042: Rapid multi-hop layering across 3 or more accounts",
    why: "Rule R042 why: Funds (5M+ LAK) were forwarded across a chain of 3 or more accounts within 2 hours while retaining 70%+ of the value.",
  },
  R043: {
    title: "Rule R043: Destination is a shared recipient of multiple risky accounts",
    why: "Rule R043 why: Graph analysis detected this destination receiving funds from 2 or more flagged or restricted accounts.",
  },
  R044: {
    title: "Rule R044: Dense ring of accounts transferring back and forth",
    why: "Rule R044 why: Tightly connected group of 4 or more accounts moved 50M+ LAK among themselves in a closed network.",
  },
  R045: {
    title: "Rule R045: Account linked to multiple independent risky networks",
    why: "Rule R045 why: Cross-bank money-flow graph linked this account to 2 or more separate flagged or restricted fraud networks.",
  },
  R046: {
    title: "Rule R046: Account enumeration across many target accounts in 5 minutes",
    why: "Rule R046 why: One actor probed 20+ P2P accounts or 150+ total target accounts via lookup inquiries within 5 minutes.",
  },
  R047: {
    title: "Rule R047: Transfer recipient differs from the inquired account",
    why: "Rule R047 why: The final transfer recipient did not match the account returned during the lookup inquiry for the same reference.",
  },
  R048: {
    title: "Rule R048: Burst of failed account lookup errors (probing attack)",
    why: "Rule R048 why: Repeated invalid-account inquiry errors within 5 minutes (while the destination bank itself was healthy, not in outage).",
  },
  C001: {
    title: "Rule C001: Mule account collecting from many banks and draining out",
    why: "Rule C001 why: Combined pattern — many P2P senders from multiple banks poured funds in and 85%+ was rapidly cashed out.",
  },
  C002: {
    title: "Rule C002: Late-night account takeover pattern (new recipient + amount spike)",
    why: "Rule C002 why: Combined pattern — unusual 20x+ amount sent between 00:00–05:00 to a brand-new recipient never paid before.",
  },
  C003: {
    title: "Rule C003: Small test transfer then large transfer on watchlisted account",
    why: "Rule C003 why: Combined pattern — small probe transfer followed within 30 minutes by 100M+ LAK involving a watchlisted account.",
  },
  C004: {
    title: "Rule C004: Rapid fund consolidation routed into a risky network",
    why: "Rule C004 why: Combined pattern — rapid multi-sender consolidation flowing directly into a graph-flagged risky destination.",
  },
  C005: {
    title: "Rule C005: Rapid mule fund-spraying burst across many accounts",
    why: "Rule C005 why: Combined pattern — high-speed transfers spraying funds to many distinct recipients across banks within minutes.",
  },
  C006: {
    title: "Rule C006: Fast circular wash transfer of matching amounts within 60 minutes",
    why: "Rule C006 why: Combined pattern — nearly identical transfer amounts cycled around a loop of accounts within 60 minutes.",
  },
  C007: {
    title: "Rule C007: Dormant account woken up to receive and split large funds",
    why: "Rule C007 why: Combined pattern — long-inactive account suddenly received a huge inflow spike and immediately dispersed it to multiple accounts.",
  },
  A001: {
    title: "AI A001: Multi-factor behavioral anomaly against account profile",
    why: "AI A001 why: Transfer simultaneously broke this account normal amount ceiling (p95), active-hour clock, destination bank corridor, and recipient history.",
  },
  A002: {
    title: "AI A002: Isolation Forest extreme anomaly (Top 0.1% outlier)",
    why: "AI A002 why: The 128-tree Isolation Forest AI model trained on live cross-bank traffic flagged this transaction as an extreme multi-dimensional outlier.",
  },
  A003: {
    title: "Rule A003: Cold-start account breaking corridor peer ceiling",
    why: "Rule A003 why: A brand-new account without prior history sent an unusually high amount for this bank corridor and time slot.",
  },
  A004: {
    title: "Rule A004: Near-threshold smurfing or rapid 10-minute cross-bank bridge",
    why: "Rule A004 why: Repeated transfers split just below round limits within 30 minutes, or funds collected across banks and drained out within 10 minutes.",
  },
  A005: {
    title: "Rule A005: Multi-signal high-confidence risk convergence",
    why: "Rule A005 why: Multiple independent behavioral, historical, and network risk checks simultaneously flagged this transfer.",
  },
  A006: {
    title: "Rule A006: High-value reversal storm in 30 minutes",
    why: "Rule A006 why: 4 or more high-value reversals totaling 20M+ LAK within 30 minutes while destination banks were healthy.",
  },
  A007: {
    title: "Rule A007: Synchronized multi-bank strike within 3 minutes",
    why: "Rule A007 why: 4 or more distinct senders from 2+ banks transferred 30M+ LAK into one account within just 3 minutes.",
  },
  A008: {
    title: "Rule A008: Rapid 15-minute account drain across multiple recipients",
    why: "Rule A008 why: Total outgoing transfers in 15 minutes reached 50M+ LAK (10x+ normal ceiling) across 3 or more recipients.",
  },
  R011: {
    title: "Rule R011: Multiple member bank fraud reports",
    why: "Rule R011 why: Account received 2 or more independent fraud reports from member banks.",
  },
  R012: {
    title: "Rule R012: Active open member bank fraud case",
    why: "Rule R012 why: Member bank reported an active open fraud investigation on this account.",
  },
  R013: {
    title: "Rule R013: Prior account suspension history",
    why: "Rule R013 why: Member bank reported prior account suspension history on this entity.",
  },
  R031: {
    title: "Rule R031: First-time cross-border corridor high transfer",
    why: "Rule R031 why: Account initiated a high-value transfer on a first-time cross-border corridor.",
  },
  R035: {
    title: "Rule R035: Transfer near account tier limit",
    why: "Rule R035 why: Transfer amount approached the maximum daily ceiling for this account tier.",
  },
  R049: {
    title: "Rule R049: New unrecognized device hash",
    why: "Rule R049 why: Originating bank signaled login from a newly seen device before this transfer.",
  },
  R050: {
    title: "Rule R050: Recent password or MFA change",
    why: "Rule R050 why: Originating bank signaled a recent password, PIN, or MFA credential change before this transfer.",
  },
  C008: {
    title: "Rule C008: New device plus auth change and high-value transfer",
    why: "Rule C008 why: High-confidence account takeover signal — new device and credential change followed immediately by a 10M+ LAK transfer.",
  },
};
