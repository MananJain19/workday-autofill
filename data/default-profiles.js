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
      phoneNumber: "9876543210",
      addressLine1: "Flat 101",
      addressLine2: "Sample Society",
      addressLine3: "Sample Locality",
      city: "Pune",
      state: "Maharashtra",
      postalCode: "411001",
      country: "India",
      linkedinUrl: "https://www.linkedin.com/in/your-handle",
      githubUrl: "https://github.com/your-username",
      fatherFullName: "Father Full Name"
    },

    // Strict priority order — locks in the first valid match
    howDidYouHearChain: ["LinkedIn", "Indeed", "Job Fest", "Job Fair", "Other", "Others"],

    education: [
      {
        schoolFallbacks: [
          "Your Exact University Name",
          "University Short Name",
          "Other",
          "School Not Listed",
          "Not Listed"
        ],
        degreeFallbacks: [
          "Bachelor of Technology",
          "B.Tech",
          "Bachelor of Engineering",
          "Bachelor's Degree"
        ],
        fieldOfStudyFallbacks: [
          "Electronics and Communications Engineering",
          "Electronics and Communication Engineering",
          "Electronics and Communication",
          "Electronics & Communication",
          "Electronics Engineering",
          "Electrical and Computer Engineering",
          "Electrical Engineering",
          "Artificial Intelligence and Machine Learning",
          "Computer Science"
        ],
        gpa: "8.0",
        fromMonth: "08",
        fromYear: "2023",
        toMonth: "06",
        toYear: "2027"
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
        proficiencyLevel: "intermediate", // auto-picks 3/5 on 5-point scales & 2/3 on 3-point scales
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
      mostRecentEmployerStartDate: "07/01/2026", // MM/DD/YYYY
      currentBaseSalary: "NA (Currently an Intern)",
      expectedAnnualSalary: "INR 10 LPA",
      additionalIncentive: "",
      noticePeriod: "Immediately Available",
      currentLocation: "Pune",
      preferredLocations: ["Pune", "Bengaluru", "Hyderabad"]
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