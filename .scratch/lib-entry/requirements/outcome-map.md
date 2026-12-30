# Outcome map — lib-entry

Approved: not yet
Journeys: four. The feature has three actor journeys (the vendor building a budget, the review loop between the COR and the vendor, and changing an approved budget through a change request) and more than eight outcomes; the fourth journey holds everything proposed for a later release.

Each outcome is what one actor gets done, signed off by a tester in one sitting. The numbers are IDs, not a build order: how the outcomes are built and in what order is the build team's.

**Changed 2026-12-20.** Thirteen indirect requirements (spec #3 to #15, RUL-8001 to RUL-8013) added outcomes 21 and 22 and extended 06 and 16. Not approved yet, so no approval is affected.

**Changed 2026-12-29.** Change requests are their own journey, E-D, in the first release (spec #24 and #25). Outcome 16 moved into it from E-C and was narrowed to the vendor's part; outcomes 23 to 26 are new. Their requirements are CCR-1 to CCR-30 in `docs/lib-ccr-requirements.md`, which replaces the inventory's change request entries (listed there under "What this replaces"). Not approved yet, so no approval is affected.

**Built on proposals.** The release of each outcome follows the proposed answers to Q-2 to Q-23 in `.scratch/open-questions.md`, which the user has not yet validated. Only Q-1 has an answer (2026-12-20, spec #2): one entry model ships, grid or spreadsheet, undecided which.

**Entry model.** Outcomes are about the budget, not the model, so grid items (IDs 1xxx, 2xxx) and spreadsheet items (7xxx) for the same job sit under the same outcome. Requirements are written once where the two agree; where only one model does something, the requirement is tagged `grid only` or `spreadsheet only`. The spreadsheet view has nothing under outcomes 10 to 17 and almost nothing under 06 and 09: if it is the one that ships, those outcomes still stand and it has to gain them.

## Journeys

| Journey | What it delivers | Why it is its own journey |
|---|---|---|
| E-A Build the budget | A vendor enters a complete, valid budget for a contract and submits it | One actor, from an empty budget to submit |
| E-B Review and approve | The COR marks, edits, returns or approves; the vendor responds; the CO gets a workbook | Two actors taking turns on a submitted budget |
| E-D Change an approved budget | The COR opens a change request; the vendor changes the budget; both see what differs from the version in force; the COR approves it, and the new version takes effect when the amendment is issued | It starts from an approved budget, not an empty one, and it ends when the amendment is issued, not at approval. Everything in it is a comparison against the version in force |
| E-C Later | Copy, import, subcontract bid detail, other views, entry conveniences, rate table upkeep | Everything proposed for after the first release |

## Goals

| Actor | Goal |
|---|---|
| Vendor | Get this contract's budget entered, correct and within the contract value, and sent to BPA |
| Vendor | Fix what BPA sent back and send it again |
| COR | Check a vendor's budget line by line and tell the vendor exactly what must change |
| COR | Correct a small thing myself instead of sending the budget back |
| COR | Decide: return it, approve it, or reopen it when the CO asks for an edit |
| COR | Give the CO the budget in the form the CO reads |
| Vendor | Change the approved budget once my COR has opened a change request, and see what I changed |
| COR | Open a change to an approved budget, or withdraw it, without the approved budget losing force meanwhile |
| COR | See exactly what a change does to the approved budget before approving it |
| COR | Put the new version in force once the amendment is issued |
| Vendor (later) | Start from last year's budget or my own workbook instead of from nothing |
| Administrator (later) | Keep the published rates current |

## Backbone

Vendor builds the budget: start → enter lines (common, personnel and fringe, travel, other sections) → set up indirect → add subcontracts → check and submit
Review: COR reviews and marks → COR edits a value → COR decides → vendor responds and resubmits → COR hands the workbook to the CO
Change: COR opens a change request → vendor starts the change from the approved version → vendor changes the budget and submits → vendor and COR compare it with the version in force → COR reviews, returns or approves → COR hands a fresh workbook to the CO → COR records the amendment and the new version takes effect (the COR can withdraw at any step before that)

## Outcomes

| # | Outcome (actor + goal) | Actor | Journey | Step(s) | Release | Covers |
|---|---|---|---|---|---|---|
| 01 | Vendor starts a budget on a contract | Vendor | E-A | Start | first | ACT-1001, ACT-2001, ACT-3001, ACT-4001, ACT-5001, ACT-7001, OBJ-1001, OBJ-1002, OBJ-2004, OBJ-3002, OBJ-3003, OBJ-5001, SCR-1001, SCR-1006, SCR-1009, SCR-2003, SCR-4007, SCR-5001, SCR-5002, SCR-7001, STA-1001 to 1003, STA-2001 to 2004, STA-2039, STA-5001 to 5003, STA-5038, STA-7010, STA-7011, ACN-1002, ACN-1003, ACN-1007, ACN-1009, ACN-1017, ACN-2005, ACN-2006, ACN-2014 to 2016, ACN-5004, ACN-7025, RUL-1005, RUL-1071, RUL-2001, RUL-2003, RUL-2004, RUL-2006, RUL-2010 to 2012, RUL-3001, RUL-3003, RUL-4052, RUL-5048, RUL-5050, RUL-5051, RUL-5064 |
| 02 | Vendor adds, edits, moves and removes cost lines | Vendor | E-A | Enter lines | first | OBJ-1003, OBJ-1005, OBJ-1012, OBJ-2001, OBJ-3004, OBJ-7002, SCR-1003, SCR-1005, SCR-1010, SCR-2001, SCR-2002, SCR-2004, SCR-2009, SCR-7003, SCR-7004, SCR-7007, STA-1009, STA-1013, STA-1014, STA-1019, STA-1023, STA-1026, STA-1031, STA-1044, STA-1051, STA-1052, STA-1054, STA-1055, STA-2019, STA-2020, STA-2022, STA-2041, STA-3033, STA-7015, STA-7016, STA-7018, STA-7019, ACN-1004, ACN-1010, ACN-1011, ACN-1028, ACN-1037, ACN-1040, ACN-1041, ACN-1047, ACN-1048, ACN-1061 to 1063, ACN-1066, ACN-1067, ACN-2001, ACN-2002, ACN-2004, ACN-2007, ACN-2008, ACN-2011, ACN-2012, ACN-2018 to 2020, ACN-2046, ACN-2064, ACN-2065, ACN-2073, ACN-7013, ACN-7014, ACN-7019 to 7022, ACN-7028, ACN-7029, ACN-7032, ACN-7036, ACN-7037, ACN-7041, ACN-7046, ACN-7048, RUL-1001 to 1004, RUL-1027, RUL-1049, RUL-1051 to 1053, RUL-1057, RUL-1065, RUL-2002, RUL-2008, RUL-2009, RUL-2020 to 2024, RUL-2032, RUL-2042, RUL-2049, RUL-2053, RUL-2075, RUL-2080 to 2082, RUL-2097, RUL-2098, RUL-3002, RUL-3004, RUL-3005, RUL-3046, RUL-3047, RUL-3055, RUL-3089, RUL-3090, RUL-3102, RUL-7004, RUL-7018, RUL-7021, RUL-7024 to 7027, RUL-7029, RUL-7041, RUL-7048, RUL-7051 |
| 03 | Vendor budgets personnel and fringe | Vendor | E-A | Enter lines | first | OBJ-1006 to 1008, OBJ-2006, OBJ-2008, OBJ-3005 to 3008, OBJ-4006, OBJ-7003 to 7005, SCR-1004, SCR-4004, SCR-7009, STA-1005 to 1008, STA-1015, STA-1018, STA-1021, STA-1027, STA-1029, STA-1030, STA-1035, STA-1036, STA-1042, STA-1046, STA-2031 to 2035, STA-2037, STA-3021 to 3026, STA-3028, STA-3029, STA-4037 to 4040, STA-7012 to 7014, STA-7022, STA-7023, STA-7030, ACN-1005, ACN-1015, ACN-1018, ACN-1031, ACN-1043, ACN-1049 to 1051, ACN-1059, ACN-1060, ACN-2028, ACN-2047 to 2052, ACN-2054, ACN-2066, ACN-2067, ACN-3001 to 3003, ACN-3014, ACN-4013, ACN-4014, ACN-4017, ACN-4018, ACN-7012, ACN-7023, ACN-7040, RUL-1017 to 1026, RUL-1047, RUL-1062, RUL-2007, RUL-2026 to 2028, RUL-2040, RUL-2044, RUL-2047, RUL-2048, RUL-2051, RUL-2076 to 2079, RUL-2083, RUL-2087, RUL-3007 to 3019, RUL-3048, RUL-3049, RUL-3103, RUL-3105, RUL-4034 to 4037, RUL-4039, RUL-5052, RUL-5059, RUL-7017, RUL-7019, RUL-7020, RUL-7042, RUL-7044, RUL-7045, RUL-7057 |
| 04 | Vendor budgets travel | Vendor | E-A | Enter lines | first | OBJ-1004, OBJ-1011, OBJ-2002, OBJ-2005, OBJ-3009 to 3011, OBJ-4007, OBJ-7006, SCR-1007, SCR-2007, SCR-3002, SCR-4005, SCR-7005, SCR-7008, STA-1010, STA-1024, STA-1037, STA-1038, STA-1057, STA-2005, STA-2038, STA-3001 to 3010, STA-4041 to 4048, STA-7024 to 7026, STA-7032, STA-7033, ACN-1012 to 1014, ACN-1019, ACN-1021 to 1025, ACN-1032, ACN-1033, ACN-1039, ACN-1044, ACN-1045, ACN-1052, ACN-1053, ACN-1056, ACN-1057, ACN-2009, ACN-2010, ACN-2030 to 2032, ACN-2034 to 2039, ACN-2044, ACN-2055 to 2058, ACN-3004 to 3008, ACN-4019 to 4023, ACN-7016, ACN-7017, ACN-7026, ACN-7027, ACN-7031, ACN-7038, ACN-7039, ACN-7043 to 7045, RUL-1029 to 1035, RUL-1037, RUL-2025, RUL-2052, RUL-2054, RUL-2056, RUL-2057, RUL-2064 to 2066, RUL-2071, RUL-2072, RUL-2084, RUL-3021 to 3023, RUL-3025 to 3030, RUL-3032 to 3034, RUL-3104, RUL-4040 to 4046, RUL-7031, RUL-7034, RUL-7035 |
| 05 | Vendor budgets vehicles, supplies and equipment, meetings, rent and other direct costs | Vendor | E-A | Enter lines | first | OBJ-3012, STA-1022, STA-1028, STA-1032 to 1034, STA-1039 to 1041, STA-2021, STA-3011 to 3015, STA-3017, STA-3019, STA-3020, STA-3030, ACN-1029, ACN-1030, ACN-1034 to 1036, ACN-1042, ACN-1046, ACN-1054, ACN-1055, ACN-2059 to 2062, ACN-2068, ACN-3010, ACN-3011, ACN-4015, ACN-7024, ACN-7047, RUL-1038 to 1046, RUL-1048, RUL-2039, RUL-2041, RUL-2045, RUL-2050, RUL-2058 to 2063, RUL-2085, RUL-3036 to 3040, RUL-3042 to 3045, RUL-3050, RUL-3052, RUL-4038, RUL-7036 to 7040 |
| 06 | Vendor sets up indirect | Vendor | E-A | Indirect | first | OBJ-1013, OBJ-2007, OBJ-3013 to 3015, OBJ-4001 to 4003, SCR-4001, SCR-4002, STA-1004, STA-2008 to 2015, STA-3031, STA-3032, STA-3037, STA-4001 to 4020, STA-4022, ACN-1008, ACN-2017, ACN-3013, ACN-4001 to 4011, ACN-4016, RUL-1060, RUL-1061, RUL-2013 to 2016, RUL-2018, RUL-2019, RUL-2088, RUL-3056 to 3070, RUL-4001 to 4018, RUL-4020, RUL-4021, RUL-5058, RUL-7046, RUL-8003, RUL-8010, RUL-8012 |
| 07 | Vendor budgets a subcontract with its own budget | Vendor | E-A | Subcontracts | first | ACT-6001, OBJ-1009, OBJ-3016, OBJ-6007, OBJ-6009, OBJ-7007, OBJ-7008, SCR-1011, SCR-2006, SCR-2010, SCR-3001, SCR-6004, SCR-6005, SCR-7006, STA-1020, STA-1049, STA-1056, STA-2006, STA-2030, STA-3038, STA-6018, STA-6021 to 6024, STA-6029, STA-6030, STA-7004, STA-7009, STA-7027, ACN-1016, ACN-1038, ACN-2024 to 2027, ACN-2070, ACN-3015, ACN-6012, ACN-6014, ACN-6015, ACN-6025, ACN-6026, ACN-7006, ACN-7035, RUL-1015, RUL-1058, RUL-2043, RUL-2094, RUL-3092 to 3098, RUL-3101, RUL-6038 to 6042, RUL-6044 to 6049, RUL-6054, RUL-6055, RUL-6058, RUL-7010 to 7015 |
| 08 | Vendor checks the budget against the contract value and submits | Vendor | E-A | Check and submit | first | OBJ-3019, OBJ-3020, OBJ-4004, OBJ-4005, OBJ-7001, OBJ-7010, SCR-4003, SCR-7002, STA-1043, STA-1047, STA-1048, STA-1050, STA-2007, STA-4023 to 4028, STA-4031 to 4034, STA-5005, STA-7001 to 7003, STA-7005, STA-7006, STA-7020, STA-7029, ACN-4012, ACN-5024, ACN-7003 to 7005, RUL-1006 to 1014, RUL-1016, RUL-1059, RUL-1064, RUL-2034, RUL-3054, RUL-3071 to 3087, RUL-4022 to 4027, RUL-4029 to 4031, RUL-4033, RUL-5023, RUL-5024, RUL-5065, RUL-7005 to 7009, RUL-7016, RUL-7047 |
| 09 | COR reviews a submitted budget and marks lines | COR | E-B | Review | first | ACT-1002, ACT-2002, ACT-3002, ACT-4002, ACT-5002, ACT-6002, ACT-7002, OBJ-1010, OBJ-2003, OBJ-5002, OBJ-5003, SCR-1008, SCR-2008, SCR-5008, STA-1011, STA-1016, STA-1017, STA-1045, STA-1053, STA-2025, STA-2026, STA-2028, STA-2029, STA-2040, STA-3036, STA-4021, STA-4036, STA-5004, STA-5006, STA-5012 to 5014, STA-5016, STA-5022, STA-6028, ACN-1064, ACN-1065, ACN-2022, ACN-2023, ACN-2071, ACN-5016 to 5018, ACN-5023, RUL-1054 to 1056, RUL-1066, RUL-2005, RUL-2035 to 2038, RUL-2089, RUL-4019, RUL-5001, RUL-5004 to 5008, RUL-5020, RUL-5021, RUL-5029, RUL-5055, RUL-5061, RUL-5066 |
| 10 | COR edits a value directly (not prototyped) | COR | E-B | Review | first | RUL-2017, RUL-2095, RUL-5025, RUL-5026, RUL-6056 |
| 11 | COR returns or approves the budget, and reopens an approved one | COR | E-B | Decide | first | OBJ-5004, SCR-5010, STA-5008, STA-5010, STA-5011, STA-5018 to 5020, ACN-5015, ACN-5019 to 5021, RUL-5002, RUL-5003, RUL-5010 to 5017, RUL-5028, RUL-5060, RUL-5062, RUL-5068 |
| 12 | Vendor addresses a returned budget and resubmits | Vendor | E-B | Respond | first | SCR-5009, STA-4029, STA-4030, STA-4035, STA-5007, STA-5009, STA-5015, STA-5017, STA-5021, ACN-5022, RUL-4028, RUL-4032, RUL-5009, RUL-5018, RUL-5019, RUL-5022, RUL-5027, RUL-5067 |
| 13 | COR downloads the budget as an Excel workbook for the CO (not prototyped) | COR | E-B | Hand to CO | first | RUL-5063 |
| 21 | Vendor and COR see how indirect treats each cost, and override it with a reason (not prototyped) | Vendor, COR | E-A | Indirect | first | RUL-8004 to 8009, RUL-8014 |
| 22 | Administrator keeps each organization's indirect terms and their history (not prototyped) | Administrator | E-A | Indirect | first | RUL-8001, RUL-8002 |
| 14 | Vendor copies a budget, or a section's lines, from another contract | Vendor | E-C | Start | later | OBJ-5009, OBJ-6005, OBJ-6006, SCR-5005, SCR-6002, SCR-6003, STA-5034, STA-5036, STA-5037, STA-6012 to 6017, ACN-2013, ACN-5001, ACN-5002, ACN-5005, ACN-6006 to 6011, RUL-5038, RUL-5046, RUL-5049, RUL-5053, RUL-6027 to 6037 |
| 15 | Vendor imports lines from a spreadsheet file | Vendor | E-C | Start | later | OBJ-6001 to 6004, SCR-6001, STA-6001 to 6011, ACN-1006, ACN-2029, ACN-2072, ACN-5003, ACN-6001 to 6005, ACN-6027, RUL-1069, RUL-2092, RUL-2093, RUL-6001 to 6023, RUL-6025, RUL-6026, RUL-6059, RUL-6060 |
| 23 | COR opens a change request on an approved budget, or withdraws it | COR | E-D | Open | first | CCR-1 to CCR-8, CCR-23 |
| 16 | Vendor starts the change from the approved version, changes the budget and submits it | Vendor | E-D | Start, change | first | CCR-31, CCR-32, CCR-15, CCR-17 to CCR-20, STA-2023, RUL-2090, RUL-8013; what the inventory holds beyond these is replaced by the CCR requirements |
| 24 | Vendor and COR see what a change request changes against the version in force | Vendor, COR | E-D | Compare | first | CCR-9 to CCR-14, CCR-16 |
| 25 | COR reviews a changed budget and returns or approves it | COR | E-D | Review and decide | first | CCR-21, CCR-22, CCR-24, CCR-25; the review itself is outcomes 09, 11 and 12 |
| 26 | COR records that the amendment was issued and the new version takes effect | COR | E-D | Take effect | first | CCR-26 to CCR-30 |
| 17 | Vendor records bid results, cost share and who prepared a subcontract's budget | Vendor | E-C | Subcontracts | later | OBJ-6008, OBJ-6010, SCR-6006, STA-6019, STA-6020, STA-6025 to 6027, ACN-6013, ACN-6016 to 6024, RUL-3099, RUL-3100, RUL-6043, RUL-6050 to 6053, RUL-6057 |
| 18 | Vendor or COR sees the budget by accounting code and in summary | Vendor, COR | E-C | Read | later | OBJ-4008, OBJ-7011, SCR-1002, SCR-2005, SCR-4006, SCR-7010, STA-2016 to 2018, STA-2024, STA-4049 to 4052, STA-7007, STA-7008, STA-7035, STA-7036, ACN-1001, ACN-2021, ACN-4024, ACN-4025, ACN-7007 to 7011, ACN-7018, RUL-2029 to 2031, RUL-2091, RUL-3088, RUL-4047 to 4051, RUL-7028, RUL-7049, RUL-7050, RUL-7053 |
| 19 | Vendor uses entry conveniences: repeated trips, reorder, undo, duplicate | Vendor | E-C | Enter lines | later | OBJ-7009, STA-1012, STA-1025, STA-3034, STA-7017, STA-7021, STA-7028, STA-7031, STA-7034, ACN-1020, ACN-1026, ACN-1027, ACN-1058, ACN-2003, ACN-2033, ACN-2040 to 2043, ACN-2045, ACN-2063, ACN-3009, ACN-7015, ACN-7030, ACN-7033, ACN-7034, ACN-7042, RUL-1028, RUL-1036, RUL-1050, RUL-1070, RUL-2033, RUL-2055, RUL-2067 to 2070, RUL-2073, RUL-2074, RUL-3024, RUL-3035, RUL-7022, RUL-7023, RUL-7030, RUL-7032, RUL-7033, RUL-7052, RUL-7054 |
| 20 | Administrator maintains the published rate tables | Administrator | E-C | Rates | later | ACT-2003, ACT-3004, ACT-4004, ACT-5004, ACT-7003, OBJ-3018, RUL-3031, RUL-3041 |

Items per outcome as of 2026-12-20, before E-D was added, so 16's count is of the replaced entries and 23 to 26 have none (all, of which grid, of which spreadsheet view): 01 62/36/5 · 02 128/84/33 · 03 143/73/20 · 04 141/66/21 · 05 76/44/7 · 06 104/22/1 · 07 77/20/14 · 08 87/18/20 · 09 67/31/1 · 10 5/2/0 · 11 26/0/0 · 12 18/0/0 · 13 1/0/0 · 14 40/1/0 · 15 56/6/0 · 16 49/2/0 · 17 26/0/0 · 18 42/12/16 · 19 48/26/18 · 20 8/1/1. The rest of each count comes from the shared data, indirect, review, import and subcontract files.

## Open questions by outcome

| # | Open questions |
|---|---|
| all | Q-1 (entry model), Q-21 (statuses), Q-31 (saving), Q-37 (limits, whole dollars), Q-41 (permissions), Q-43 (scale, access), Q-44 (CO questions) |
| 01 | Q-9, Q-28, Q-39 |
| 02 | Q-6, Q-23, Q-28, Q-29, Q-38 |
| 03 | Q-3, Q-15, Q-22, Q-38 |
| 04 | Q-7, Q-8, Q-40 |
| 05 | Q-15, Q-30, Q-40 |
| 06 | Q-2, Q-25, Q-26, Q-46, Q-49 |
| 21 | Q-47, Q-48, Q-51 |
| 22 | Q-45 |
| 07 | Q-11, Q-12, Q-13, Q-42 |
| 08 | Q-19, Q-33, Q-39 |
| 09 | Q-5, Q-14, Q-34 |
| 10 | Q-4 |
| 11 | Q-10, Q-14, Q-20, Q-27, Q-36 |
| 12 | Q-5, Q-27, Q-35 |
| 13 | Q-17, Q-20 |
| 14, 15 | Q-9 |
| 16 | Q-10, Q-50, CCR Q4, CCR Q8 |
| 23 | CCR Q1, CCR Q6, CCR Q7, CCR Q9 |
| 24 | CCR Q5 (what the CO's workbook shows for a change), Q-55 A4 |
| 25 | Q-4 (the COR changing a value directly, which CCR-24 depends on) |
| 26 | CCR Q2, CCR Q3 |
| 17 | Q-11 |
| 18 | Q-6, Q-16 |
| 19 | Q-1, Q-8, Q-15 |
| 20 | Q-40 |

## Covered by standing requirements

Who may edit in which status, saving as you go, whole-dollar display, read-only roles:
- ACT-1003, ACT-3003, ACT-4003, ACT-5003, ACT-5006, ACT-6003, STA-2027, RUL-1067, RUL-1068, RUL-3053, RUL-7003

## Dependencies on other features

| Needs | Owned by | Used by outcomes |
|---|---|---|
| The contract record: number, vendor, period of performance, contract value, COR (OBJ-3001, OBJ-3017, OBJ-4009, OBJ-5010, OBJ-5011, STA-5040, STA-5041, ACN-5025, RUL-5054, RUL-5056, RUL-5057) | the contract record; its header is `contract-nav`'s | 01, 08 |
| The vendor's indirect rate records | CBFish's existing rate records | 06, 07 |
| The change request's own process outside the budget: its number, routing and other content (spec #31) | unowned; needs its own discovery | 23, 26 |
| The workbook for a change: original amount, change and current amount (WB-12 in `docs/lib-workbook-requirements.md`) | outcome 13 | 24, 25 |
| The invoice tool's link to the latest approved budget | invoice review | 13 |
| Applying the budget's indirect treatment and per-period rates on invoices (RUL-8011, spec #13) | invoice review; this feature stores what it needs (Q-49) | 06, 21 |

## Out of scope

| Item | Why |
|---|---|
| ACN-7001, ACN-7002, RUL-2096, RUL-2099, RUL-3020, RUL-7001, RUL-7002 | prototype artifact: lens switches, the view switch, broadcasts between components |
| OBJ-7012, STA-2036, STA-3016, STA-3018, STA-3027, STA-3035, ACN-2053, ACN-2069, ACN-3012, RUL-1063, RUL-2046, RUL-2086, RUL-3006, RUL-3051, RUL-3091, RUL-6024, RUL-7043, RUL-7055, RUL-7056 | proposed dropped (Q-15): personnel administrative or technical split, rate steps, work-element allocation per line, automatic filing by capitalization threshold |
| ACT-5005 | manager or area lead QC after COR approval: outside CBFish in the first release (Q-20) |

## Groupings I was least sure of

- **02 against 08** (15 items torn): a problem shown on a line is both part of entering the line and the per-line face of a submit check. I put the check and its count in 08 and the line's own message in 02 to 05. The alternative is one "validation" outcome, which a tester could not sign off without entering every kind of line.
- **04 against 19** (14 items): a trip as one destination with lines and a subtotal is first release (04); number of trips, 75% days and drag-to-group are later (19). If Q-8 goes the other way, 19's trip items move into 04.
- **03 against 05** (12 items): Budget settings holds both the fringe method (03) and the capitalization threshold (05). It sits in 03; the threshold field is 05's.
- **07 against 17** (12 items): the subcontract page mixes what the proposal keeps (name, type, vendor, indirect, work elements) with what it defers (bids, cost share, preparer). If Q-11 says BPA requires those, 17 merges into 07.
- **09 against 12** (10 items): the same mark is one thing to the COR who writes it and another to the vendor who answers it. Split by actor.
- **06, 21 and 22** (added 2026-12-20 from spec #3 to #15): indirect is now three outcomes. 06 is the contract's terms being applied and flagged; 21 is the per-cost determination, its basis and overrides, shared by the vendor who overrides and the COR who reads the basis (two actors, so it may split by actor when written); 22 is keeping the organization's terms. RUL-8013 (recognize a possible CCR) sits in 16, which is `later`: if the notice is wanted in the first release it moves to 11. Outcome 06 as harvested describes vendor picking, which Q-46 proposes to replace.
- **10 and 13** have almost no inventory behind them (5 items and 1): they come from the discovery doc, not the prototype, and will be written as `decided, not built`.
- **18** mixes the by-code summary with the summary view and the spreadsheet view's filter, sort and search. If the spreadsheet view ships, search and filter probably belong in 02.
- **01** is large (62 items) because sections, expand and collapse landed there. It could split into "start a budget" and "choose the budget's sections".

- **E-D, outcomes 16 and 23 to 26** (added 2026-12-29): the journey is split by who acts and when they can stop. 24 has two actors because the comparison is one screen both read; it may split by actor when written. 25 adds almost nothing of its own to 09, 11 and 12: it is here so a tester signs off a changed budget going through review, not to restate the review. Withdrawing sits in 23 with opening, as the COR's other decision about whether a change exists; it could as well be 25's third verdict. A line item transfer and a change that does not touch the budget are kinds of change request (CCR-4), not journeys or outcomes of their own.
- **16's inventory items**: the inventory describes the earlier change panel, where the vendor started the change. Its 49 items under 16 are not redistributed across 23 to 26; the CCR requirements stand in their place until the inventory is harvested again.

## Orphans

- none. ACT-5005 (manager or area lead QC) was reported as an orphan and is placed under Out of scope, pending Q-20.
