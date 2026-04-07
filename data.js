const committeeIndexes = {
  house: {
    "House of Representatives": "hcham",
    "Criminal Justice": "cj",
    "Administration of Criminal Justice": "cj",
    "Agriculture": "ag",
    "Agriculture, Forestry, Aquaculture, and Rural Development": "ag",
    "Appropriations": "ap",
    "Civil Law": "cl",
    "Civil Law and Procedure": "cl",
    "Commerce": "co",
    "Education": "ed",
    "Health & Welfare": "hw",
    "Health and Welfare": "hw",
    "House & Governmental": "hg",
    "House and Governmental Affairs": "hg",
    "Insurance": "in",
    "JLCB": "jlcb",
    "Joint Legislative Committee on the Budget": "jlcb",
    "Judiciary": "ju",
    "Labor & Industrial": "li",
    "Labor and Industrial Relations": "li",
    "Municipal": "mp",
    "Municipal, Parochial and Cultural Affairs": "mp",
    "Natural Resources": "nr",
    "Natural Resources and Environment": "nr",
    "Retirement": "re",
    "Transportation": "tr",
    "Transportation, Highways and Public Works": "tr",
    "Ways & Means": "wm",
    "Ways and Means": "wm"
  },
  senate: {
    "Senate": "scham",
    "Agriculture": "ag",
    "Agriculture, Forestry, Aquaculture, and Rural Development": "ag",
    "Commerce, Consumer Protection and International Affairs": "com",
    "Education": "ed",
    "Environmental Quality": "envq",
    "Finance": "fnce",
    "Health & Welfare": "hw",
    "Health and Welfare": "hw",
    "Insurance": "in",
    "Judiciary A": "juda",
    "Judiciary B": "judb",
    "Judiciary C": "judc",
    "Local and Municipal Affairs": "lma",
    "Labor & Industrial": "li",
    "Labor and Industrial Relations": "li",
    "Natural Resources": "nr",
    "Senate & Governmental": "sg",
    "Senate and Governmental Affairs": "sg",
    "Retirement": "re",
    "Revenue and Fiscal Affairs": "rfa",
    "Transportation, Highways and Public Works": "tr"
  }
};

const defaultMeetings = {
  house: [
    {
      committee: "Education",
      time: "9:00 AM",
      room: "R1",
      siteStatus: "scheduled",
      workflowStarted: false,
      status: "pending",
      done: false,
      agenda: false,
      video1: false,
      video2: false,
      rollcall: false
    }
  ],
  senate: [
    {
      committee: "Judiciary A",
      time: "9:00 AM",
      room: "Hainkel",
      siteStatus: "scheduled",
      workflowStarted: false,
      status: "pending",
      done: false,
      video1: false,
      video2: false
    }
  ]
};