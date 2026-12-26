
export const DEFAULT_DATA = {
  activeProfileId: "software_engineer",

  // Shared across every application — edit locally with your own details
  base: {
    personal: {
      prefix: "Mr.",
      givenName: "First",
      middleName: "",
      familyName: "Last",
      email: "you@example.com",
      phoneDeviceType: "Mobile",
      phoneCountryCode: "+91",
      phoneNumber: "9870000010",
      addressLine1: "Flat 101",
      addressLine2: "Sample Society",
      addressLine3: "Sample Locality",
      city: "Pune",
      state: "Maharashtra",
      postalCode: "411001",
      country: "India",

      linkedinUrl: "https://www.linkedin.com/in/abcd",
      githubUrl: "https://github.com/abcd",
      portfolioUrl: "https://abcd.github.io/Portfolio",
      websiteUrl: "https://abcd.github.io/Portfolio",

      fatherFullName: "Father Full Name"
    },

    // Strict priority order — locks in the first valid match
    howDidYouHearChain: [
      "LinkedIn",
      "Indeed",
      "Job Fest",
      "Job Fair",
      "Other",
      "Others"
    ],

    education: [
      {
        schoolFallbacks: [
          "College Name"
        ],

        degreeFallbacks: [
          "Bachelor of Technology",
          "B.Tech",
          "Bachelor of Engineering",
          "Bachelor's Degree"
        ],

        fieldOfStudyFallbacks: [
          "Information Technology"
        ],

        gpa: "8",
        fromMonth: "08",
        fromYear: "2023",
        toMonth: "06",
        toYear: "2026"
      }
    ],

    languages: [
      {
        language: "English",
        fluent: true,
        proficiencyLevel: "fluent",
        proficiencyFallbacks: [
          "Fluent",
          "Native",
          "Bilingual",
          "Full Professional",
          "Professional",
          "Advanced",
          "High"
        ]
      },
      {
        language: "Hindi",
        fluent: true,
        proficiencyLevel: "fluent",
        proficiencyFallbacks: [
          "Native",
          "Fluent",
          "Bilingual",
          "Full Professional",
          "Advanced",
          "High"
        ]
      },
      {
        language: "German",
        fluent: false,
        proficiencyLevel: "intermediate",
        proficiencyFallbacks: [
          "3 - Intermediate",
          "2 - Intermediate",
          "Intermediate",
          "Conversational",
          "Limited Working",
          "Working",
          "Moderate",
          "Medium"
        ]
      }
    ],

    compensationAndLogistics: {
      mostRecentEmployer: "Acme Technologies Pvt. Ltd.",
      mostRecentEmployerStartDate: "07/01/2026",
      currentBaseSalary: "NA (Currently an Intern)",
      expectedAnnualSalary: "INR 10 LPA",
      additionalIncentive: "",
      noticePeriod: "Immediately Available",
      currentLocation: "Pune",
      preferredLocations: [
        "Pune",
        "Bengaluru",
        "Hyderabad"
      ]
    },

    // Default answers for standard compliance & voluntary disclosure questions
    complianceDefaults: {
      authorizedToWork: "Yes",
      requiresSponsorship: "No",
      relativesAtCompany: "No",
      referredByEmployee: "No",
      vendorWorker: "No",
      previouslyApplied: "No",
      otherBusinessEngagement: "No",
      requiresAdjustments: "No",
      additionalDisclosure: "No",
      armedForces: "No",
      finraLicense: "I do not hold a FINRA license"
    }
  },

  // Role-specific overrides
  profiles: {
    software_engineer: {
      label: "Software Engineer",
      resumeKey: "resume_software_engineer",
      resumeFileName: "Resume_SWE.pdf",

      workExperience: [
        {
          jobTitle: "Software Engineering Intern",
          company: "Acme Technologies Pvt. Ltd.",
          location: "Remote",
          currentlyWorkHere: true,
          fromMonth: "06",
          fromYear: "2026",
          toMonth: "",
          toYear: "",
          roleDescription: [
            "• Developed Python backend services and REST APIs using FastAPI and MongoDB.",
            "• Built automated validation workflows and refactored scripts to improve reliability."
          ].join("\n")
        }
      ],

      skills: [
        "Python",
        "C++",
        "SQL",
        "Data Structures and Algorithms",
        "FastAPI",
        "REST APIs",
        "MongoDB",
        "Git",
        "GitHub",
        "Docker",
        "AWS"
      ],

      certifications: [
        { name: "Sample Cloud Certification" }
      ]
    },

    ml_da_engineer: {
      label: "ML / Data Analytics Engineer",
      resumeKey: "resume_ml_da_engineer",
      resumeFileName: "Resume_ML_DA.pdf",

      workExperience: [
        {
          jobTitle: "Data Analyst Intern",
          company: "Acme Technologies Pvt. Ltd.",
          location: "Remote",
          currentlyWorkHere: true,
          fromMonth: "06",
          fromYear: "2026",
          toMonth: "",
          toYear: "",
          roleDescription: [
            "• Built automated Python data collection and preprocessing pipelines using Pandas and Selenium.",
            "• Trained and evaluated classification models using Scikit-learn and gradient boosting libraries."
          ].join("\n")
        }
      ],

      skills: [
        "Python",
        "SQL",
        "Pandas",
        "NumPy",
        "Scikit-learn",
        "Machine Learning",
        "Data Visualization",
        "FastAPI",
        "Selenium",
        "MongoDB",
        "Git"
      ],

      certifications: [
        { name: "Sample Data Analytics Certification" }
      ]
    }
  },

  // Tier 1 cache for company-specific questions (used in Phase 3)
  qaCache: {}
};
