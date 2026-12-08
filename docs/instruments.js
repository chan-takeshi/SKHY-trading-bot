"use strict";

// Profiles and source-linked readings verified for the 7 December 2026 edition.
const instrumentProfiles = {
  "SPY": {
    "name": "State Street SPDR S&P 500 ETF",
    "kind": "ETF",
    "focus": "US large-cap equities",
    "about": "SPY follows the S&P 500. It holds shares across sectors, with larger companies receiving more weight according to the market value of shares available to investors. A handful of the largest companies can therefore move the fund even when the average stock barely changes.",
    "drivers": "Compare the index return with an equal-weighted S&P 500 to see whether a move is broad or concentrated in a few large holdings.",
    "reference": "https://stockanalysis.com/etf/spy/",
    "reading": {
      "title": "S&P announces December changes to its US large-, mid- and small-cap indices",
      "url": "https://press.spglobal.com/2026-12-04-Cheniere-Energy-and-Roivant-Sciences-Set-to-Join-S-P-500-Others-to-Join-S-P-MidCap-400-and-S-P-SmallCap-600",
      "publisher": "S&P Dow Jones Indices",
      "context": "Fund or market coverage",
      "published": "2026-12-04"
    },
    "role": "The configuration gives SPY a separate job: hold half the account in broad US equities. Its core position is topped up or trimmed when its weight drifts more than five percentage points from target."
  },
  "QQQ": {
    "name": "Invesco QQQ ETF",
    "kind": "ETF",
    "focus": "Nasdaq-100 equities",
    "about": "QQQ tracks the Nasdaq-100, a basket of large nonfinancial companies listed on Nasdaq. Its modified market-cap weighting gives the largest businesses substantial influence. Holdings span technology, consumer businesses and other industries.",
    "drivers": "Earnings from the largest constituents and changes in their index weights help explain why QQQ can diverge from SPY.",
    "reference": "https://stockanalysis.com/etf/qqq/",
    "reading": {
      "title": "Invesco reviews QQQ’s performance relative to the S&P 500",
      "url": "https://www.invesco.com/us/en/insights/qqq-monthly-review.html",
      "publisher": "Invesco",
      "context": "Fund or market coverage",
      "published": "2026-11-19"
    },
    "role": "Alongside SPY, QQQ lets the ranking pick out strength concentrated in large Nasdaq-listed companies."
  },
  "IWM": {
    "name": "iShares Russell 2000 ETF",
    "kind": "ETF",
    "focus": "US small-cap equities",
    "about": "IWM follows the Russell 2000, giving exposure to the smaller companies in the Russell US equity universe. It spreads assets across a much wider set of businesses than a large-cap benchmark. Borrowing conditions can matter more for smaller firms that depend on bank financing.",
    "drivers": "Look for changes in credit availability, domestic business demand and Russell index membership.",
    "reference": "https://stockanalysis.com/etf/iwm/",
    "reading": {
      "title": "Market recap compares the Russell 2000 with the large-cap US indices",
      "url": "https://stockanalysis.com/news/pr/277834-five-straight-losses-one-divergence-where-the-major-indexes-stand-now/",
      "publisher": "PR Newswire",
      "context": "Fund or market coverage",
      "published": "2026-11-19"
    },
    "role": "IWM gives smaller US companies a place in the ranking, where their returns can diverge from the large-cap core."
  },
  "DIA": {
    "name": "SPDR Dow Jones Industrial Average ETF",
    "kind": "ETF",
    "focus": "US blue-chip equities",
    "about": "DIA holds the companies in the Dow Jones Industrial Average. The Dow weights its 30 constituents by share price, so a high-priced stock can have more influence than a much larger company with a lower share price.",
    "drivers": "Check which of the highest-priced constituents moved. Stock splits can change a company's influence without changing the value of the company.",
    "reference": "https://stockanalysis.com/etf/dia/",
    "reading": {
      "title": "A long-run comparison of inflation-adjusted Dow, S&P 500 and Nasdaq returns",
      "url": "https://www.etftrends.com/equity-etf-content-hub/sp-500-dow-nasdaq-real-returns-since-2000-peak-october-2026/",
      "publisher": "ETF Trends",
      "context": "Fund or market coverage"
    },
    "role": "DIA adds a price-weighted basket of established US companies to compare with SPY’s market-cap weighting."
  },
  "MDY": {
    "name": "SPDR S&P MidCap 400 ETF",
    "kind": "ETF",
    "focus": "US mid-cap equities",
    "about": "MDY tracks the S&P MidCap 400, a benchmark for midsized US companies. Its holdings sit between large-cap and small-cap benchmarks and span multiple industries. Constituents can move into or out of the index as their size and eligibility change.",
    "drivers": "Quarterly index changes and earnings across domestic industrial and consumer businesses can help explain moves.",
    "reference": "https://stockanalysis.com/etf/mdy/",
    "reading": {
      "title": "S&P announces December changes to its US large-, mid- and small-cap indices",
      "url": "https://press.spglobal.com/2026-12-04-Cheniere-Energy-and-Roivant-Sciences-Set-to-Join-S-P-500-Others-to-Join-S-P-MidCap-400-and-S-P-SmallCap-600",
      "publisher": "S&P Dow Jones Indices",
      "context": "Fund or market coverage",
      "published": "2026-12-04"
    },
    "role": "MDY fills the gap between the large companies in SPY and the smaller companies in IWM."
  },
  "XLK": {
    "name": "Technology Select Sector SPDR ETF",
    "kind": "ETF",
    "focus": "Information technology",
    "about": "XLK holds the technology-sector companies in the S&P 500, including semiconductor, software and hardware businesses. Sector classification determines eligibility, so some well-known internet businesses appear in other sector funds.",
    "drivers": "Compare semiconductor demand with enterprise software spending. A move driven by a large chipmaker can obscure weakness elsewhere in the fund.",
    "reference": "https://stockanalysis.com/etf/xlk/",
    "reading": {
      "title": "Report describes Microsoft, Nvidia and OpenAI plans for interoperable AI agents",
      "url": "https://www.reuters.com/business/nvidia-openai-microsoft-form-consortium-make-ai-agents-interoperable-bloomberg-2026-12-07/",
      "publisher": "Reuters",
      "context": "Sector company",
      "published": "2026-12-07"
    },
    "role": "XLK lets a technology-sector rebound qualify without the ranking depending on a single company."
  },
  "XLF": {
    "name": "Financial Select Sector SPDR ETF",
    "kind": "ETF",
    "focus": "Financials",
    "about": "XLF groups the S&P 500's financial companies, including banks, insurers, capital-markets firms and payment businesses. Those companies earn money in different ways, from interest on loans to transaction and management fees.",
    "drivers": "Watch loan losses, the difference between lending and funding rates, and deal activity. They affect different parts of the portfolio.",
    "reference": "https://stockanalysis.com/etf/xlf/",
    "reading": {
      "title": "J.P. Morgan publishes its 2027 outlook for alternative investments",
      "url": "https://stockanalysis.com/news/pr/354060-j-p-morgan-releases-2027-alternative-investments-outlook-highlighting-selectivity-and-expertise-as-private-and-public-markets-converge/",
      "publisher": "PR Newswire",
      "context": "Sector company"
    },
    "role": "XLF gives banks and other financial firms a collective return to compare with the broader US market."
  },
  "XLE": {
    "name": "Energy Select Sector SPDR ETF",
    "kind": "ETF",
    "focus": "Energy equities",
    "about": "XLE holds energy companies within the S&P 500. Its exposure comes through producers, integrated oil companies and energy-service businesses. Returns reflect operating costs, capital spending and shareholder distributions as well as fuel prices.",
    "drivers": "Compare oil and gas prices with refining margins and production guidance from the fund's larger holdings.",
    "reference": "https://stockanalysis.com/etf/xle/",
    "reading": {
      "title": "Chevron announces its 2027 capital spending budget",
      "url": "https://www.chevron.com/newsroom/2026/q4/chevron-announces-2027-capex-budget",
      "publisher": "Chevron",
      "context": "Sector company",
      "published": "2026-12-02"
    },
    "role": "XLE captures energy producers as a sector, complementing the oil-futures exposure in USO."
  },
  "XLV": {
    "name": "Health Care Select Sector SPDR ETF",
    "kind": "ETF",
    "focus": "Health care",
    "about": "XLV groups S&P 500 health-care companies. The portfolio spans drug manufacturers, medical-device businesses, insurers and other health-care providers. A drug approval and a change in insurance reimbursement can affect these holdings very differently.",
    "drivers": "Watch clinical results and patent timelines for manufacturers, and medical costs and payment rates for insurers.",
    "reference": "https://stockanalysis.com/etf/xlv/",
    "reading": {
      "title": "Johnson & Johnson reports late-stage bladder cancer study results",
      "url": "https://www.reuters.com/business/healthcare-pharmaceuticals/johnson-johnsons-bladder-cancer-therapy-meets-main-goal-late-stage-trial-2026-12-03/",
      "publisher": "Reuters",
      "context": "Sector company",
      "published": "2026-12-03"
    },
    "role": "XLV adds diversified healthcare exposure alongside individual drugmakers and insurers."
  },
  "XLI": {
    "name": "Industrial Select Sector SPDR ETF",
    "kind": "ETF",
    "focus": "Industrials",
    "about": "XLI holds industrial companies drawn from the S&P 500. Exposure includes aerospace, machinery, transport and business services. Order books can signal future demand before manufacturers record revenue from deliveries.",
    "drivers": "Follow new orders, cancellations, freight volumes and the cost of turning a backlog into completed deliveries.",
    "reference": "https://stockanalysis.com/etf/xli/",
    "reading": {
      "title": "Malaysia Aviation Group selects GE engines for its new 787s",
      "url": "https://stockanalysis.com/news/pr/161328-malaysia-aviation-group-selects-ge-aerospace-genx-engines-to-power-new-787-dreamliners/",
      "publisher": "GlobeNewswire",
      "context": "Sector company",
      "published": "2026-11-25"
    },
    "role": "XLI lets the strategy compare broad industrial strength with individual manufacturers such as Caterpillar."
  },
  "XLY": {
    "name": "Consumer Discretionary Select Sector SPDR ETF",
    "kind": "ETF",
    "focus": "Consumer discretionary",
    "about": "XLY holds S&P 500 companies selling goods and services people can more readily postpone, including cars, travel, restaurants and discretionary retail. Its largest holdings can dominate daily performance.",
    "drivers": "Compare transaction volumes with price increases. Household credit conditions and promotions can affect both sales and margins.",
    "reference": "https://stockanalysis.com/etf/xly/",
    "reading": {
      "title": "Home Depot expands its AI planning tool for professional customers",
      "url": "https://www.pymnts.com/news/retail/2026/home-depot-expands-ai-planning-tool-to-lock-in-pro-loyalty/",
      "publisher": "PYMNTS",
      "context": "Sector company"
    },
    "role": "XLY captures businesses tied to discretionary spending, giving the ranking a counterpart to consumer staples."
  },
  "XLP": {
    "name": "Consumer Staples Select Sector SPDR ETF",
    "kind": "ETF",
    "focus": "Consumer staples",
    "about": "XLP holds S&P 500 companies associated with everyday purchases such as food, drinks and household products, alongside staples retailers. Repeat purchases can support sales while input costs still put pressure on margins.",
    "drivers": "Look at unit volumes, pricing and whether customers are trading down to retailers' own brands.",
    "reference": "https://stockanalysis.com/etf/xlp/",
    "reading": {
      "title": "Walmart reports fiscal third-quarter results",
      "url": "https://corporate.walmart.com/news/2026/11/walmart-releases-q3-fy27-earnings",
      "publisher": "Walmart",
      "context": "Sector company",
      "published": "2026-11-19"
    },
    "role": "XLP groups consumer-staples businesses so their relative strength can be measured alongside more cyclical sectors."
  },
  "XLU": {
    "name": "Utilities Select Sector SPDR ETF",
    "kind": "ETF",
    "focus": "Utilities",
    "about": "XLU owns the S&P 500's utility companies, including electric and multi-utility operators. Regulated businesses generally seek approval to recover infrastructure spending through customer rates, which can create a lag between investment and earnings.",
    "drivers": "Watch regulatory rate decisions, financing costs and electricity demand in regions where the largest utilities operate.",
    "reference": "https://stockanalysis.com/etf/xlu/",
    "reading": {
      "title": "November review compares performance across the S&P 500 sectors",
      "url": "https://get.ycharts.com/resources/blog/monthly-market-wrap/",
      "publisher": "YCharts",
      "context": "Fund or market coverage"
    },
    "role": "XLU adds utilities, whose regulated revenues and sensitivity to interest rates can produce a distinct trend."
  },
  "XLB": {
    "name": "Materials Select Sector SPDR ETF",
    "kind": "ETF",
    "focus": "Materials",
    "about": "XLB provides exposure to the S&P 500 materials sector, including chemicals, metals, construction materials and packaging. Its holdings supply inputs to other industries, so customers' production schedules matter to sales.",
    "drivers": "Watch industrial orders and the spread between raw-material costs and the prices producers receive for finished materials.",
    "reference": "https://stockanalysis.com/etf/xlb/",
    "reading": {
      "title": "November review compares performance across the S&P 500 sectors",
      "url": "https://get.ycharts.com/resources/blog/monthly-market-wrap/",
      "publisher": "YCharts",
      "context": "Fund or market coverage"
    },
    "role": "XLB brings materials producers into the comparison, capturing an equity response to commodity demand."
  },
  "XLRE": {
    "name": "Real Estate Select Sector SPDR ETF",
    "kind": "ETF",
    "focus": "S&P 500 real estate",
    "about": "XLRE holds S&P 500 real-estate businesses, including equity real-estate investment trusts. Their properties can range from warehouses to data centres and apartments. Different property types can experience very different demand cycles.",
    "drivers": "Compare occupancy and leasing spreads by property type, along with debt maturities and refinancing rates.",
    "reference": "https://stockanalysis.com/etf/xlre/",
    "reading": {
      "title": "Higher rates accompany a fall in October commercial property activity",
      "url": "https://www.cnbc.com/2026/11/24/commercial-real-estate-activity-falls-14percent-in-october.html",
      "publisher": "CNBC",
      "context": "Property market"
    },
    "role": "XLRE isolates real estate within the S&P 500, complementing the broader property universe in VNQ."
  },
  "XLC": {
    "name": "Communication Services Select Sector SPDR ETF",
    "kind": "ETF",
    "focus": "Communication services",
    "about": "XLC groups S&P 500 communication-services stocks across interactive media, entertainment and telecoms. Advertising-funded platforms have different economics from subscription services and network operators.",
    "drivers": "Track advertising demand, subscriber trends and network spending. Large platform holdings can drive the fund even when telecom shares are flat.",
    "reference": "https://stockanalysis.com/etf/xlc/",
    "reading": {
      "title": "Verizon agrees to acquire broadband operator Fidium",
      "url": "https://www.reuters.com/world/verizon-acquire-fiber-optic-broadband-operator-fidium-65-billion-deal-2026-12-07/",
      "publisher": "Reuters",
      "context": "Sector company",
      "published": "2026-12-07"
    },
    "role": "XLC adds communications and media businesses as a sector-level candidate."
  },
  "SMH": {
    "name": "VanEck Semiconductor ETF",
    "kind": "ETF",
    "focus": "Semiconductor equities",
    "about": "SMH follows the MVIS US Listed Semiconductor 25 Index. It includes US-listed businesses involved in chip production and semiconductor equipment, including companies headquartered overseas. Its focused portfolio can move sharply on news from a few large holdings.",
    "drivers": "Separate demand for finished chips from spending on manufacturing equipment. Those parts of the cycle can turn at different times.",
    "reference": "https://stockanalysis.com/etf/smh/",
    "reading": {
      "title": "Fund flows draw attention as semiconductor shares decline",
      "url": "https://invezz.com/news/2026/12/07/smh-and-soxx-outflows-spike-as-chip-stocks-drop-opportunity-or-warning-sign/",
      "publisher": "Invezz",
      "context": "Fund or market coverage"
    },
    "role": "SMH isolates chipmakers so a semiconductor trend can be compared with the wider technology sector."
  },
  "IBB": {
    "name": "iShares Biotechnology ETF",
    "kind": "ETF",
    "focus": "Biotechnology equities",
    "about": "IBB follows the NYSE Biotechnology Index and holds a basket of biotechnology and pharmaceutical companies. A portfolio spreads individual clinical risks across firms, while industry-wide changes to financing or drug pricing can affect many holdings together.",
    "drivers": "Watch trial results and regulatory decisions alongside financing conditions for companies that still depend on external capital.",
    "reference": "https://stockanalysis.com/etf/ibb/",
    "reading": {
      "title": "Biotechnology shares gain as IBB reaches a 52-week high",
      "url": "https://www.nasdaq.com/articles/biotech-hitting-new-highs-while-tech-struggles-2-stocks-leading-charge",
      "publisher": "Nasdaq / MarketBeat",
      "context": "Fund or market coverage",
      "published": "2026-12-01"
    },
    "role": "IBB isolates biotechnology, giving the scan an industry-level alternative to broad healthcare."
  },
  "VNQ": {
    "name": "Vanguard Real Estate ETF",
    "kind": "ETF",
    "focus": "US listed real estate",
    "about": "VNQ holds publicly traded real-estate companies and equity real-estate investment trusts. Shareholders get exposure to rental businesses and property operators through listed equities. Property type, debt structure and lease length all influence returns.",
    "drivers": "Compare property-level occupancy and rent growth with debt refinancing costs. A warehouse portfolio can behave differently from an office portfolio.",
    "reference": "https://stockanalysis.com/etf/vnq/",
    "reading": {
      "title": "Higher rates accompany a fall in October commercial property activity",
      "url": "https://www.cnbc.com/2026/11/24/commercial-real-estate-activity-falls-14percent-in-october.html",
      "publisher": "CNBC",
      "context": "Fund or market coverage"
    },
    "role": "VNQ adds a broad listed-property basket so the scan can pick up real-estate trends beyond individual companies."
  },
  "EFA": {
    "name": "iShares MSCI EAFE ETF",
    "kind": "ETF",
    "focus": "Developed markets outside North America",
    "about": "EFA tracks large- and mid-cap equities in developed markets across Europe, Australasia and the Far East. The benchmark excludes the US and Canada. For a US-dollar investor, both local share prices and exchange rates affect returns.",
    "drivers": "Compare local-market returns with changes in the euro, yen and other portfolio currencies against the dollar.",
    "reference": "https://stockanalysis.com/etf/efa/",
    "reading": {
      "title": "European stocks retreat ahead of the Federal Reserve decision",
      "url": "https://www.reuters.com/markets/europe/european-shares-edge-lower-tech-weighs-gdp-data-fed-focus-2026-12-07/",
      "publisher": "Reuters",
      "context": "Fund or market coverage",
      "published": "2026-12-07"
    },
    "role": "EFA adds developed markets outside the US and Canada to the daily return comparison."
  },
  "EEM": {
    "name": "iShares MSCI Emerging Markets ETF",
    "kind": "ETF",
    "focus": "Emerging-market equities",
    "about": "EEM follows the MSCI Emerging Markets Index across large- and mid-cap companies in multiple countries. Country weights, industry concentration and currency moves can make its returns very different from a US equity index.",
    "drivers": "Read country-specific news alongside changes in the US dollar. A move in a heavily weighted market can dominate the overall fund.",
    "reference": "https://stockanalysis.com/etf/eem/",
    "reading": {
      "title": "Indonesian stocks react to a potential MSCI emerging-markets status change",
      "url": "https://www.etftrends.com/indonesia-stocks-tank-fresh-msci-em-downgrade-threat/",
      "publisher": "ETF Trends",
      "context": "Fund or market coverage"
    },
    "role": "EEM gives emerging-market equities a place alongside developed-market and US funds."
  },
  "EWJ": {
    "name": "iShares MSCI Japan ETF",
    "kind": "ETF",
    "focus": "Japanese equities",
    "about": "EWJ tracks large- and mid-cap Japanese equities through the MSCI Japan Index. The fund trades in dollars while the underlying shares trade mainly in yen, giving US investors exposure to both Japanese stocks and the currency.",
    "drivers": "Compare the yen's move with local stock performance, Bank of Japan policy and earnings from major exporters.",
    "reference": "https://stockanalysis.com/etf/ewj/",
    "reading": {
      "title": "Bank of Japan’s December rate decision draws attention",
      "url": "https://www.reuters.com/business/boj-set-raise-rates-december-cautious-back-to-back-hike-sources-say-2026-12-07/",
      "publisher": "Reuters",
      "context": "Fund or market coverage",
      "published": "2026-12-07"
    },
    "role": "EWJ isolates Japan so its market can qualify even when a wider international basket follows a different trend."
  },
  "FXI": {
    "name": "iShares China Large-Cap ETF",
    "kind": "ETF",
    "focus": "Chinese large-cap equities",
    "about": "FXI tracks the FTSE China 50 Index, which focuses on large Chinese companies listed in Hong Kong. Its eligibility rules and concentrated holdings give it a different mix from broad mainland Chinese equity benchmarks.",
    "drivers": "Watch policy announcements, the earnings of its largest holdings and movements in Hong Kong-listed Chinese shares.",
    "reference": "https://stockanalysis.com/etf/fxi/",
    "reading": {
      "title": "China’s private services survey shows faster activity and weaker employment",
      "url": "https://www.reuters.com/business/finance/chinas-services-activity-growth-quickens-employment-falls-private-pmi-shows-2026-12-03/",
      "publisher": "Reuters",
      "context": "Fund or market coverage",
      "published": "2026-12-03"
    },
    "role": "FXI provides targeted exposure to large Chinese companies alongside the broader emerging-market fund."
  },
  "TLT": {
    "name": "iShares 20+ Year Treasury Bond ETF",
    "kind": "ETF",
    "focus": "Long-dated US Treasuries",
    "about": "TLT holds US Treasury bonds with more than 20 years remaining to maturity. Its long duration makes its price particularly sensitive to changes in long-term yields. The portfolio rolls forward as bonds age and new issues qualify.",
    "drivers": "Compare long-term Treasury yields and inflation expectations with the move in TLT. A rise in yields generally lowers existing bond prices.",
    "reference": "https://stockanalysis.com/etf/tlt/",
    "reading": {
      "title": "US Treasury yields steady ahead of the Federal Reserve meeting",
      "url": "https://www.wsj.com/economy/trade/u-s-treasury-yields-edge-up-feds-wednesday-policy-decision-awaited-13fb2e21",
      "publisher": "The Wall Street Journal",
      "context": "Fund or market coverage",
      "published": "2026-12-07"
    },
    "role": "TLT adds long-dated Treasury bonds, a way to compare strength at the long end of the yield curve with equities."
  },
  "IEF": {
    "name": "iShares 7-10 Year Treasury Bond ETF",
    "kind": "ETF",
    "focus": "Intermediate US Treasuries",
    "about": "IEF holds US Treasury securities in the seven-to-ten-year maturity range. It provides intermediate-duration exposure and pays out income earned by the portfolio. Its rate sensitivity differs from both short-term bills and long-dated Treasury funds.",
    "drivers": "Follow moves around the 10-year Treasury yield and changes in expectations for inflation and future policy rates.",
    "reference": "https://stockanalysis.com/etf/ief/",
    "reading": {
      "title": "US Treasury yields steady ahead of the Federal Reserve meeting",
      "url": "https://www.wsj.com/economy/trade/u-s-treasury-yields-edge-up-feds-wednesday-policy-decision-awaited-13fb2e21",
      "publisher": "The Wall Street Journal",
      "context": "Fund or market coverage",
      "published": "2026-12-07"
    },
    "role": "IEF adds intermediate Treasury maturities as a shorter-duration counterpart to TLT."
  },
  "HYG": {
    "name": "iShares iBoxx $ High Yield Corporate Bond ETF",
    "kind": "ETF",
    "focus": "High-yield corporate bonds",
    "about": "HYG holds a portfolio of liquid, US-dollar-denominated, below-investment-grade corporate bonds. Its return reflects coupon income, changes in government yields and changes in the extra yield investors demand for credit risk.",
    "drivers": "Compare high-yield credit spreads with Treasury yields. Credit spreads can widen even when government bond yields fall.",
    "reference": "https://stockanalysis.com/etf/hyg/",
    "reading": {
      "title": "Vanguard examines differences in credit risk across high-yield bonds",
      "url": "https://corporate.vanguard.com/content/corporatesite/us/en/corp/articles/beyond-ccc-high-yield-appears-resilient.html",
      "publisher": "Vanguard",
      "context": "Fund or market coverage",
      "published": "2026-11-10"
    },
    "role": "HYG brings below-investment-grade corporate credit into the scan, alongside higher-quality corporate bonds in LQD."
  },
  "LQD": {
    "name": "iShares iBoxx $ Investment Grade Corporate Bond ETF",
    "kind": "ETF",
    "focus": "Investment-grade corporate bonds",
    "about": "LQD tracks liquid, US-dollar-denominated investment-grade corporate bonds. It combines interest-rate exposure with the credit risk of corporate issuers. A broad portfolio reduces reliance on any single borrower.",
    "drivers": "Compare Treasury yields with investment-grade credit spreads to distinguish rate-driven losses from concerns about corporate credit.",
    "reference": "https://stockanalysis.com/etf/lqd/",
    "reading": {
      "title": "US Treasury yields steady ahead of the Federal Reserve meeting",
      "url": "https://www.wsj.com/economy/trade/u-s-treasury-yields-edge-up-feds-wednesday-policy-decision-awaited-13fb2e21",
      "publisher": "The Wall Street Journal",
      "context": "Fund or market coverage",
      "published": "2026-12-07"
    },
    "role": "LQD adds investment-grade corporate bonds so the scan can distinguish their trend from Treasuries and high-yield credit."
  },
  "GLD": {
    "name": "SPDR Gold Shares",
    "kind": "Bullion trust",
    "focus": "Gold bullion trust",
    "about": "GLD is a trust backed by physical gold. Its shares give exposure to bullion prices after trust expenses. There is no operating company generating earnings, and each share's metal entitlement gradually falls as expenses are paid.",
    "drivers": "Follow gold prices, real interest rates, dollar movements and published changes in the trust's gold holdings.",
    "reference": "https://stockanalysis.com/etf/gld/",
    "reading": {
      "title": "Gold pulls back from a two-week high ahead of the Fed meeting",
      "url": "https://www.reuters.com/world/india/gold-retreats-over-two-week-high-fed-decision-focus-2026-12-07/",
      "publisher": "Reuters",
      "context": "Fund or market coverage",
      "published": "2026-12-07"
    },
    "role": "GLD gives the ranking exposure to gold without requiring the bot to trade futures or hold bullion."
  },
  "SLV": {
    "name": "iShares Silver Trust",
    "kind": "Bullion trust",
    "focus": "Silver bullion trust",
    "about": "SLV is backed by physical silver, giving shareholders exposure to bullion prices after trust expenses. Silver serves both industrial users and precious-metals investors, so changes in manufacturing demand and investment flows can affect its price.",
    "drivers": "Compare silver with gold and with industrial demand indicators. Trust holdings provide a separate view of investor flows.",
    "reference": "https://stockanalysis.com/etf/slv/",
    "reading": {
      "title": "Commodity index rebalancing puts gold and silver in focus",
      "url": "https://www.reuters.com/business/energy/gold-silver-get-support-commodity-index-rebalancing-january-2026-12-07/",
      "publisher": "Reuters",
      "context": "Fund or market coverage",
      "published": "2026-12-07"
    },
    "role": "SLV adds silver as a separate candidate, so the precious-metals comparison extends beyond gold."
  },
  "USO": {
    "name": "United States Oil Fund",
    "kind": "Commodity fund",
    "focus": "Crude-oil futures fund",
    "about": "USO seeks to reflect daily changes in a benchmark linked to light, sweet crude oil. It uses futures and other oil-related instruments and must replace expiring contracts. The cost or benefit of rolling contracts can make longer-term returns diverge from spot oil.",
    "drivers": "Look at the gap between near-term and later WTI futures contracts as well as inventory reports and production decisions.",
    "reference": "https://stockanalysis.com/etf/uso/",
    "reading": {
      "title": "Crude oil declines as traders weigh conflicting supply signals",
      "url": "https://www.reuters.com/business/energy/oil-slips-third-session-concerns-about-rising-supplies-us-economy-2026-12-07/",
      "publisher": "Reuters",
      "context": "Fund or market coverage",
      "published": "2026-12-07"
    },
    "role": "USO adds an oil-futures-linked instrument alongside the shares of energy producers."
  },
  "SKHY": {
    "name": "SK hynix",
    "kind": "Depositary receipt",
    "focus": "Memory semiconductors · ADR",
    "about": "SK hynix manufactures DRAM and NAND flash memory, including high-bandwidth memory used with AI accelerators and storage products used in servers and devices. SKHY is the US-traded depositary receipt for shares in the South Korean company.",
    "drivers": "Track memory selling prices, customer qualification of new high-bandwidth products, fabrication capacity and currency movements.",
    "reference": "https://stockanalysis.com/stocks/skhy/",
    "reading": {
      "title": "SK hynix responds to reports of an Ohio chip plant",
      "url": "https://www.reuters.com/world/asia-pacific/sk-hynix-denies-report-it-plans-start-building-ohio-chip-plant-this-year-2026-12-01/",
      "publisher": "Reuters",
      "context": "Company coverage",
      "published": "2026-12-01"
    },
    "role": "SKHY was the symbol used in the bot’s earlier intraday mode. It is also configured for the daily scan, where eligibility depends on having enough price history."
  },
  "AAPL": {
    "name": "Apple",
    "kind": "Stock",
    "focus": "Consumer hardware and services",
    "about": "Apple designs devices including the iPhone, Mac and iPad, and sells services such as cloud storage, subscriptions and app distribution. Hardware upgrades drive product sales, while the installed base creates demand for services over a longer period.",
    "drivers": "Compare device sales with services revenue and gross margin. A change in product mix can affect profit even when total revenue grows.",
    "reference": "https://stockanalysis.com/stocks/aapl/",
    "reading": {
      "title": "Apple stores face reported shortages of iPhone Duo repair parts",
      "url": "https://www.reuters.com/business/retail-consumer/apple-retail-stores-face-iphone-duo-parts-shortages-bloomberg-news-reports-2026-12-02/",
      "publisher": "Reuters",
      "context": "Company coverage",
      "published": "2026-12-02"
    },
    "role": "AAPL is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in consumer devices and services to compare with the funds."
  },
  "AXP": {
    "name": "American Express",
    "kind": "Stock",
    "focus": "Payments and consumer credit",
    "about": "American Express issues cards, lends to cardmembers and runs a payment network. It earns merchant fees when customers spend, card fees and interest on borrowing. That combination exposes it to both spending patterns and credit quality.",
    "drivers": "Watch billed business, card-fee revenue and loan write-offs. Rising spending can coexist with deterioration in customer repayments.",
    "reference": "https://stockanalysis.com/stocks/axp/",
    "reading": {
      "title": "American Express declares its quarterly common-share dividend",
      "url": "https://stockanalysis.com/news/pr/347113-american-express-declares-regular-quarterly-dividend-on-common-shares/",
      "publisher": "Business Wire",
      "context": "Company coverage"
    },
    "role": "AXP is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in card lending and payments to compare with the funds."
  },
  "BA": {
    "name": "Boeing",
    "kind": "Stock",
    "focus": "Commercial and defence aerospace",
    "about": "Boeing manufactures commercial aircraft and supplies defence, space and support services. Large aircraft orders create a backlog, but production, certification and delivery determine when much of the related cash arrives.",
    "drivers": "Distinguish orders from deliveries. Factory output, quality inspections and contract cost overruns can alter cash generation.",
    "reference": "https://stockanalysis.com/stocks/ba/",
    "reading": {
      "title": "Boeing adds flight simulators in Miami",
      "url": "https://www.tipranks.com/news/boeing-stock-nyseba-slips-despite-new-simulators-in-miami",
      "publisher": "TipRanks",
      "context": "Company coverage"
    },
    "role": "BA is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in commercial aerospace to compare with the funds."
  },
  "CAT": {
    "name": "Caterpillar",
    "kind": "Stock",
    "focus": "Heavy equipment",
    "about": "Caterpillar sells construction and mining equipment, engines and power systems through a dealer network, and also provides financing. Dealers can build or reduce inventories independently of final customer demand.",
    "drivers": "Compare dealer inventory with equipment sales to users. Mining investment, construction activity and power-generation demand affect different product lines.",
    "reference": "https://stockanalysis.com/stocks/cat/",
    "reading": {
      "title": "Caterpillar outlines a $1 billion investment in small equipment",
      "url": "https://www.barrons.com/articles/caterpillar-stock-ai-compact-construction-equipment-79500887",
      "publisher": "Barrons",
      "context": "Company coverage"
    },
    "role": "CAT is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in construction and mining machinery to compare with the funds."
  },
  "CSCO": {
    "name": "Cisco Systems",
    "kind": "Stock",
    "focus": "Networking and security",
    "about": "Cisco supplies switches, routers, security software, observability tools and collaboration products. Customers include enterprises and network operators. Hardware orders can be cyclical, while support and software subscriptions generate recurring revenue.",
    "drivers": "Watch product orders, subscription growth and the pace at which enterprise customers replace networking equipment.",
    "reference": "https://stockanalysis.com/stocks/csco/",
    "reading": {
      "title": "Cisco and Thales Alenia Space announce a partnership on AI in orbit",
      "url": "https://www.reuters.com/business/media-telecom/thales-alenia-space-cisco-announce-orbit-ai-partnership-2026-12-02/",
      "publisher": "Reuters",
      "context": "Company coverage",
      "published": "2026-12-02"
    },
    "role": "CSCO is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in networking equipment to compare with the funds."
  },
  "CVX": {
    "name": "Chevron",
    "kind": "Stock",
    "focus": "Integrated oil and gas",
    "about": "Chevron explores for and produces oil and natural gas, and operates refining, distribution and related businesses. Production volumes and commodity prices drive upstream earnings, while downstream profits depend partly on refining margins.",
    "drivers": "Separate changes in production from changes in realised prices, and compare capital spending with operating cash flow.",
    "reference": "https://stockanalysis.com/stocks/cvx/",
    "reading": {
      "title": "Chevron announces its 2027 capital spending budget",
      "url": "https://www.chevron.com/newsroom/2026/q4/chevron-announces-2027-capex-budget",
      "publisher": "Chevron",
      "context": "Company coverage",
      "published": "2026-12-02"
    },
    "role": "CVX is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in integrated oil and gas to compare with the funds."
  },
  "DIS": {
    "name": "Walt Disney",
    "kind": "Stock",
    "focus": "Media and experiences",
    "about": "Disney combines film and television production, streaming, sports media, theme parks and cruises. Its businesses earn money through advertising, subscriptions, licensing, ticket sales and visitor spending. A hit release can also support demand elsewhere in the company.",
    "drivers": "Watch streaming profitability, sports-rights costs and park attendance and spending per guest as separate measures.",
    "reference": "https://stockanalysis.com/stocks/dis/",
    "reading": {
      "title": "Disney appoints former Walmart chief Doug McMillon to its board",
      "url": "https://stockanalysis.com/news/pr/347112-the-walt-disney-company-board-appoints-doug-mcmillon-as-new-director/",
      "publisher": "Business Wire",
      "context": "Company coverage"
    },
    "role": "DIS is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in entertainment and media to compare with the funds."
  },
  "GE": {
    "name": "GE Aerospace",
    "kind": "Stock",
    "focus": "Aircraft engines and services",
    "about": "GE Aerospace makes aircraft engines and provides maintenance and spare parts for commercial and defence operators. The installed engine fleet supports service revenue long after the initial sale. GE now represents the aerospace business following its corporate separations.",
    "drivers": "Follow engine deliveries, fleet utilisation and shop visits. Supply constraints can affect new engine sales and servicing capacity differently.",
    "reference": "https://stockanalysis.com/stocks/ge/",
    "reading": {
      "title": "Malaysia Aviation Group selects GE engines for its new 787s",
      "url": "https://stockanalysis.com/news/pr/161328-malaysia-aviation-group-selects-ge-aerospace-genx-engines-to-power-new-787-dreamliners/",
      "publisher": "GlobeNewswire",
      "context": "Company coverage",
      "published": "2026-11-25"
    },
    "role": "GE is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in aircraft engines and services to compare with the funds."
  },
  "GS": {
    "name": "Goldman Sachs",
    "kind": "Stock",
    "focus": "Investment banking and markets",
    "about": "Goldman Sachs advises on deals, underwrites securities, makes markets and manages client assets. Deal completions, trading activity and the level of assets under supervision drive different revenue streams.",
    "drivers": "Compare advisory and underwriting fees with trading revenues. A volatile quarter can support client trading while delaying new issues.",
    "reference": "https://stockanalysis.com/stocks/gs/",
    "reading": {
      "title": "Goldman Sachs recruits a managing director for its technology, media and telecom group",
      "url": "https://www.reuters.com/business/finance/goldman-sachs-hires-morgan-stanleys-mary-kelly-managing-director-tmt-group-memo-2026-12-01/",
      "publisher": "Reuters",
      "context": "Company coverage",
      "published": "2026-12-01"
    },
    "role": "GS is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in investment banking and capital markets to compare with the funds."
  },
  "HD": {
    "name": "Home Depot",
    "kind": "Stock",
    "focus": "Home improvement retail",
    "about": "Home Depot sells building materials, tools and home-improvement products to homeowners and professional contractors. Large renovation projects, routine repairs and professional purchasing have different sensitivities to housing turnover and borrowing costs.",
    "drivers": "Look separately at comparable sales, transaction counts, average ticket size and demand from professional customers.",
    "reference": "https://stockanalysis.com/stocks/hd/",
    "reading": {
      "title": "Home Depot expands its AI planning tool for professional customers",
      "url": "https://www.pymnts.com/news/retail/2026/home-depot-expands-ai-planning-tool-to-lock-in-pro-loyalty/",
      "publisher": "PYMNTS",
      "context": "Company coverage"
    },
    "role": "HD is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in home improvement retail to compare with the funds."
  },
  "IBM": {
    "name": "IBM",
    "kind": "Stock",
    "focus": "Enterprise technology",
    "about": "IBM sells enterprise software and infrastructure and provides consulting. Its offerings include hybrid-cloud platforms, mainframes and tools for data and automation. Customer contracts and mainframe upgrade cycles run on different schedules.",
    "drivers": "Compare recurring software revenue with consulting bookings and the stage of the mainframe product cycle.",
    "reference": "https://stockanalysis.com/stocks/ibm/",
    "reading": {
      "title": "IBM expands support for the transition to post-quantum cryptography",
      "url": "https://stockanalysis.com/news/pr/353584-ibm-accelerates-efforts-to-help-businesses-and-governments-transition-to-post-quantum-cryptography/",
      "publisher": "PR Newswire",
      "context": "Company coverage"
    },
    "role": "IBM is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in enterprise computing and consulting to compare with the funds."
  },
  "INTC": {
    "name": "Intel",
    "kind": "Stock",
    "focus": "Processors and chip manufacturing",
    "about": "Intel designs processors for PCs and data centres and operates semiconductor fabrication facilities. Its manufacturing business invests heavily in new process technologies, with profitability depending partly on yields and factory utilisation.",
    "drivers": "Watch processor demand, new manufacturing milestones and external foundry customer commitments alongside capital spending.",
    "reference": "https://stockanalysis.com/stocks/intc/",
    "reading": {
      "title": "US Supreme Court declines Intel and Google challenge to patent-review policy",
      "url": "https://www.reuters.com/business/retail-consumer/us-supreme-court-rejects-intel-google-challenge-us-agencys-patent-review-policy-2026-12-07/",
      "publisher": "Reuters",
      "context": "Company coverage",
      "published": "2026-12-07"
    },
    "role": "INTC is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in chip design and manufacturing to compare with the funds."
  },
  "JNJ": {
    "name": "Johnson & Johnson",
    "kind": "Stock",
    "focus": "Medicines and medical technology",
    "about": "Johnson & Johnson develops prescription medicines and medical technology, including products used in surgery and cardiovascular care. Drug sales depend on clinical performance and patent protection, while device demand also follows procedure volumes.",
    "drivers": "Distinguish trial and regulatory milestones from hospital demand. The former consumer-health business was separated as Kenvue.",
    "reference": "https://stockanalysis.com/stocks/jnj/",
    "reading": {
      "title": "Johnson & Johnson reports late-stage bladder cancer study results",
      "url": "https://www.reuters.com/business/healthcare-pharmaceuticals/johnson-johnsons-bladder-cancer-therapy-meets-main-goal-late-stage-trial-2026-12-03/",
      "publisher": "Reuters",
      "context": "Company coverage",
      "published": "2026-12-03"
    },
    "role": "JNJ is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in medicines and medical devices to compare with the funds."
  },
  "JPM": {
    "name": "JPMorgan Chase",
    "kind": "Stock",
    "focus": "Diversified banking",
    "about": "JPMorgan Chase operates consumer and commercial banking, investment banking, trading and asset management. It earns interest on lending and securities and receives fees from payments, transactions and investment services.",
    "drivers": "Compare net interest income and deposit costs with credit-loss provisions, investment-banking fees and capital levels.",
    "reference": "https://stockanalysis.com/stocks/jpm/",
    "reading": {
      "title": "J.P. Morgan publishes its 2027 outlook for alternative investments",
      "url": "https://stockanalysis.com/news/pr/354060-j-p-morgan-releases-2027-alternative-investments-outlook-highlighting-selectivity-and-expertise-as-private-and-public-markets-converge/",
      "publisher": "PR Newswire",
      "context": "Company coverage"
    },
    "role": "JPM is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in diversified banking to compare with the funds."
  },
  "KO": {
    "name": "Coca-Cola",
    "kind": "Stock",
    "focus": "Branded beverages",
    "about": "The Coca-Cola Company owns beverage brands and sells concentrates, syrups and finished products. Independent bottling partners handle much of the production and distribution of finished drinks, so concentrate sales and retail volumes can move differently.",
    "drivers": "Compare unit case volume with pricing and product mix. Exchange rates can materially change reported dollar revenue.",
    "reference": "https://stockanalysis.com/stocks/ko/",
    "reading": {
      "title": "Regal Entertainment signs a new supply agreement with Coca-Cola",
      "url": "https://www.wsj.com/business/media/regal-entertainment-inks-new-supply-pact-with-coke-in-another-blow-to-pepsi-623a29fd",
      "publisher": "WSJ",
      "context": "Company coverage"
    },
    "role": "KO is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in beverages to compare with the funds."
  },
  "MCD": {
    "name": "McDonald's",
    "kind": "Stock",
    "focus": "Franchised restaurants",
    "about": "McDonald's operates and franchises quick-service restaurants. At franchised locations it commonly earns royalties and rent linked to restaurant activity. Franchisee sales and the company's reported revenue therefore measure different things.",
    "drivers": "Track comparable sales, customer visits and average spending. Discounts can lift traffic while changing restaurant margins.",
    "reference": "https://stockanalysis.com/stocks/mcd/",
    "reading": {
      "title": "McDonald's launches a promotion on Discord",
      "url": "https://stockanalysis.com/news/pr/276652-locked-in-gaming-mcdonald-s-has-u-covered-on-discord/",
      "publisher": "PR Newswire",
      "context": "Company coverage"
    },
    "role": "MCD is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in quick-service restaurants to compare with the funds."
  },
  "MMM": {
    "name": "3M Company",
    "kind": "Stock",
    "focus": "Diversified manufacturing",
    "about": "3M makes industrial materials and equipment, safety products, electronics-related materials and consumer goods. Its products range from abrasives and adhesives to protective equipment. The former health-care business was spun off as Solventum.",
    "drivers": "Watch organic sales by business segment, factory utilisation and legal settlement cash payments when assessing operating results.",
    "reference": "https://stockanalysis.com/stocks/mmm/",
    "reading": {
      "title": "3M expands its enterprise AI collaboration with Amazon Web Services",
      "url": "https://stockanalysis.com/news/pr/347097-3m-expands-its-collaboration-with-aws-to-scale-enterprise-ai/",
      "publisher": "PR Newswire",
      "context": "Company coverage",
      "published": "2026-12-03"
    },
    "role": "MMM is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in diversified manufacturing to compare with the funds."
  },
  "MRK": {
    "name": "Merck & Co.",
    "kind": "Stock",
    "focus": "Pharmaceuticals and animal health",
    "about": "Merck & Co., known as MSD outside the US and Canada, develops medicines and vaccines and operates an animal-health business. Its oncology portfolio includes Keytruda. Patent timelines and new indications affect the economics of major products.",
    "drivers": "Follow clinical readouts, regulatory decisions, vaccine demand and the share of sales generated by major medicines.",
    "reference": "https://stockanalysis.com/stocks/mrk/",
    "reading": {
      "title": "FDA accepts two Merck applications for review concerning Keytruda treatments",
      "url": "https://stockanalysis.com/news/pr/317937-u-s-fda-accepts-merck-s-sblas-for-review-for-keytruda-pembrolizumab-and-keytruda-qlex-tm-pembrolizumab-and-berahyaluronidase-alfa-pmph-each-as-monotherapy-for-certain-patients-with-dmmr-advanced-or-recurrent-endometrial-cancer/",
      "publisher": "Business Wire",
      "context": "Company coverage"
    },
    "role": "MRK is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in pharmaceuticals to compare with the funds."
  },
  "MSFT": {
    "name": "Microsoft",
    "kind": "Stock",
    "focus": "Software and cloud infrastructure",
    "about": "Microsoft sells Microsoft 365 productivity software, Azure cloud services, business applications, gaming products and operating systems. Subscription contracts support recurring revenue, while expanding cloud and AI capacity requires substantial infrastructure investment.",
    "drivers": "Compare Azure growth and enterprise subscriptions with data-centre capital spending and cloud gross margins.",
    "reference": "https://stockanalysis.com/stocks/msft/",
    "reading": {
      "title": "Report describes Microsoft, Nvidia and OpenAI plans for interoperable AI agents",
      "url": "https://www.reuters.com/business/nvidia-openai-microsoft-form-consortium-make-ai-agents-interoperable-bloomberg-2026-12-07/",
      "publisher": "Reuters",
      "context": "Company coverage",
      "published": "2026-12-07"
    },
    "role": "MSFT is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in enterprise software and cloud computing to compare with the funds."
  },
  "NKE": {
    "name": "NIKE",
    "kind": "Stock",
    "focus": "Athletic footwear and apparel",
    "about": "NIKE designs and markets footwear, clothing and equipment under brands including NIKE and Jordan. It sells through wholesale partners, its own shops and digital channels. The balance between those channels affects both revenue and margin.",
    "drivers": "Watch footwear demand, inventory, markdowns and orders from wholesale partners around major product launches.",
    "reference": "https://stockanalysis.com/stocks/nke/",
    "reading": {
      "title": "Nike sets a date for fiscal second-quarter results",
      "url": "https://investors.nikeinc.com/investors/news-events-and-reports/investor-news/investor-news-details/2026/NIKE-Inc--Announces-Second-Quarter-Fiscal-2027-Earnings-and-Conference-Call/default.aspx",
      "publisher": "Nike Investor Relations",
      "context": "Company coverage",
      "published": "2026-11-20"
    },
    "role": "NKE is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in athletic footwear and apparel to compare with the funds."
  },
  "PFE": {
    "name": "Pfizer",
    "kind": "Stock",
    "focus": "Biopharmaceuticals",
    "about": "Pfizer develops and sells medicines and vaccines across areas including oncology, infectious disease and internal medicine. Sales can change sharply around product launches, patent expiries and changes in vaccine demand.",
    "drivers": "Track pivotal clinical studies, approvals and patent timelines together with how much revenue comes from newer products.",
    "reference": "https://stockanalysis.com/stocks/pfe/",
    "reading": {
      "title": "FDA accepts Pfizer’s application to review an additional use for Litfulo",
      "url": "https://stockanalysis.com/news/pr/245341-fda-accepts-pfizer-s-application-for-litfulo-for-adults-with-nonsegmental-vitiligo/",
      "publisher": "Business Wire",
      "context": "Company coverage"
    },
    "role": "PFE is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in pharmaceuticals and vaccines to compare with the funds."
  },
  "PG": {
    "name": "Procter & Gamble",
    "kind": "Stock",
    "focus": "Household and personal care",
    "about": "Procter & Gamble sells branded consumer products across categories such as fabric care, grooming, health care and baby care. Repeat purchases provide a broad demand base, while commodity inputs, promotions and currency movements affect margins.",
    "drivers": "Separate organic sales growth into volume, price and product mix to understand whether customers are buying more units.",
    "reference": "https://stockanalysis.com/stocks/pg/",
    "reading": {
      "title": "Pantene introduces a new campaign with Alix and Ashtin Earle",
      "url": "https://stockanalysis.com/news/pr/354049-pantene-and-alix-and-ashtin-earle-unveil-hair-hangover-fix-a-playful-new-campaign-for-hair-recovery/",
      "publisher": "Business Wire",
      "context": "Company coverage"
    },
    "role": "PG is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in household and personal care to compare with the funds."
  },
  "RTX": {
    "name": "RTX",
    "kind": "Stock",
    "focus": "Aerospace and defence systems",
    "about": "RTX operates Collins Aerospace, Pratt & Whitney and Raytheon. It supplies aircraft components, engines, maintenance services and defence systems. Commercial flying activity and government procurement drive different parts of the business.",
    "drivers": "Compare commercial aftermarket demand with defence orders, contract execution and engine inspection or servicing costs.",
    "reference": "https://stockanalysis.com/stocks/rtx/",
    "reading": {
      "title": "US Navy awards Raytheon a new agreement",
      "url": "https://www.tipranks.com/news/the-fly/rtxs-raytheon-awarded-other-transactional-authority-agreement-by-u-s-navy-thefly-news",
      "publisher": "TheFly",
      "context": "Company coverage"
    },
    "role": "RTX is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in aerospace and defence to compare with the funds."
  },
  "TRV": {
    "name": "Travelers Companies",
    "kind": "Stock",
    "focus": "Property and casualty insurance",
    "about": "Travelers writes commercial and personal insurance and earns investment income on its portfolio. Claims, premiums and operating expenses determine underwriting profitability. Severe weather can make individual quarters unusually volatile.",
    "drivers": "Compare the combined ratio with and without catastrophe losses, alongside renewal pricing and changes in prior-year loss reserves.",
    "reference": "https://stockanalysis.com/stocks/trv/",
    "reading": {
      "title": "Travelers introduces a tool for quoting workers’ compensation insurance",
      "url": "https://stockanalysis.com/news/pr/290452-travelers-introduces-ai-powered-quoting-tool-for-workers-compensation/",
      "publisher": "Business Wire",
      "context": "Company coverage"
    },
    "role": "TRV is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in property and casualty insurance to compare with the funds."
  },
  "UNH": {
    "name": "UnitedHealth Group",
    "kind": "Stock",
    "focus": "Health insurance and services",
    "about": "UnitedHealth Group combines UnitedHealthcare insurance with Optum's health services, technology and pharmacy businesses. Insurance margins depend partly on the relationship between premiums collected and members' medical costs.",
    "drivers": "Watch the medical care ratio, enrolment, reimbursement policy and operating performance across the Optum businesses.",
    "reference": "https://stockanalysis.com/stocks/unh/",
    "reading": {
      "title": "UnitedHealth Group expands its health-care workforce initiative in Georgia",
      "url": "https://stockanalysis.com/news/pr/264959-unitedhealth-group-expands-commitment-to-continue-to-build-georgia-s-healthcare-workforce/",
      "publisher": "Business Wire",
      "context": "Company coverage"
    },
    "role": "UNH is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in health insurance and services to compare with the funds."
  },
  "V": {
    "name": "Visa",
    "kind": "Stock",
    "focus": "Payment networks",
    "about": "Visa operates a network that connects merchants, financial institutions and consumers. It earns fees from payment volume, transaction processing and cross-border activity. Issuing banks generally extend credit and bear cardholder default risk.",
    "drivers": "Compare growth in payments volume with cross-border volumes. The mix matters because international transactions generate different fees.",
    "reference": "https://stockanalysis.com/stocks/v/",
    "reading": {
      "title": "Visa introduces a measure of financial connectivity across 42 economies",
      "url": "https://stockanalysis.com/news/pr/352629-new-visa-data-tool-measures-financial-connectivity-across-42-economies/",
      "publisher": "Business Wire",
      "context": "Company coverage"
    },
    "role": "V is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in payment networks to compare with the funds."
  },
  "VZ": {
    "name": "Verizon",
    "kind": "Stock",
    "focus": "Telecommunications",
    "about": "Verizon provides wireless connectivity, broadband and business network services. Recurring subscriptions generate much of its revenue, while spectrum and fibre or wireless network investment require significant capital.",
    "drivers": "Watch subscriber additions, customer churn, service revenue and capital spending. A promotion can win customers while raising acquisition costs.",
    "reference": "https://stockanalysis.com/stocks/vz/",
    "reading": {
      "title": "Verizon agrees to acquire broadband operator Fidium",
      "url": "https://www.reuters.com/world/verizon-acquire-fiber-optic-broadband-operator-fidium-65-billion-deal-2026-12-07/",
      "publisher": "Reuters",
      "context": "Company coverage",
      "published": "2026-12-07"
    },
    "role": "VZ is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in wireless communications to compare with the funds."
  },
  "WMT": {
    "name": "Walmart",
    "kind": "Stock",
    "focus": "Retail and membership",
    "about": "Walmart sells groceries and general merchandise through stores, clubs and online channels. It also earns membership and advertising revenue. Groceries can support steady traffic but have different margins from general merchandise.",
    "drivers": "Compare comparable-store sales, transaction growth and e-commerce profitability, alongside membership and advertising trends.",
    "reference": "https://stockanalysis.com/stocks/wmt/",
    "reading": {
      "title": "Walmart reports fiscal third-quarter results",
      "url": "https://corporate.walmart.com/news/2026/11/walmart-releases-q3-fy27-earnings",
      "publisher": "Walmart",
      "context": "Company coverage",
      "published": "2026-11-19"
    },
    "role": "WMT is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in large-scale retail to compare with the funds."
  },
  "XOM": {
    "name": "Exxon Mobil",
    "kind": "Stock",
    "focus": "Integrated energy and chemicals",
    "about": "ExxonMobil produces oil and gas and operates refining, chemicals and specialty-product businesses. Upstream profits depend on production volumes and realised prices, while refining and chemicals respond to spreads between input and selling prices.",
    "drivers": "Separate upstream volumes and commodity prices from downstream margins, then compare operating cash flow with project spending.",
    "reference": "https://stockanalysis.com/stocks/xom/",
    "reading": {
      "title": "ExxonMobil changes operations at its largest refinery to increase diesel production",
      "url": "https://www.wsj.com/business/energy-oil/see-how-exxon-is-revamping-its-biggest-refinery-to-make-more-diesel-e273a214",
      "publisher": "WSJ",
      "context": "Company coverage"
    },
    "role": "XOM is part of the January 2016 Dow constituent list used in the project’s stock tests. It gives the daily ranking an individual company in integrated energy production and refining to compare with the funds."
  }
};
