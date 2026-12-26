# Workday Autofill Helper

A Chrome browser extension that simplifies job applications by automatically filling repetitive fields on Workday career portals using reusable user profiles.

Applying to multiple jobs often means entering the same personal information, education, work experience, and skills repeatedly. **Workday Autofill Helper** aims to make this process faster and easier by automating form filling across supported Workday application pages.

## ✨ Features

- **Automated Form Filling:** Automatically fills supported fields in Workday job applications.
- **Profile Management:** Select and switch between predefined user profiles.
- **Personal Information:** Supports common personal details, contact information, and address fields.
- **Education Details:** Helps populate educational qualifications and related information.
- **Work Experience:** Supports filling professional experience details.
- **Skills & Languages:** Helps populate technical skills and language-related fields.
- **Floating Interface:** Provides an on-page interface to control autofill operations.
- **Stop Functionality:** Stop an autofill operation when needed.
- **Dynamic Form Handling:** Uses DOM-based field detection and interaction helpers to handle different Workday form layouts.

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| JavaScript | Core extension logic |
| HTML & CSS | Extension interface |
| Chrome Extensions API | Browser integration |
| Chrome Storage API | Local profile storage |
| DOM Manipulation | Detecting and interacting with form fields |
| Manifest V3 | Chrome extension architecture |

## 📁 Project Structure

```text
workday-autofill/
│
├── manifest.json
│
├── data/
│   └── default-profiles.js
│
├── src/
│   ├── background.js
│   ├── content.js
│   ├── dom-utils.js
│   └── provider.js
│
└── .gitignore
```

### Key Files

- **manifest.json** – Defines extension metadata, permissions, and supported Workday domains.
- **data/default-profiles.js** – Contains the default profile structure and predefined profile data.
- **src/background.js** – Handles background extension functionality and communication.
- **src/content.js** – Injects the autofill interface and coordinates form-filling operations.
- **src/dom-utils.js** – Contains DOM utilities for locating fields, entering values, and interacting with form controls.
- **src/provider.js** – Manages profile data and Chrome local storage operations.

## 🚀 Installation

Follow these steps to install the extension locally.

1. Clone the repository:

   ```bash
   git clone https://github.com/MananJain19/workday-autofill.git
   ```

2. Open Google Chrome.

3. Navigate to:

   ```text
   chrome://extensions/
   ```

4. Enable **Developer mode**.

5. Click **Load unpacked**.

6. Select the cloned `workday-autofill` project folder.

7. The extension should now appear in your Chrome extensions list.

## 💻 How to Use

1. Open a job application on a supported Workday career portal.
2. Wait for the Workday Autofill Helper interface to appear.
3. Select the appropriate profile.
4. Click **Fill Current Page** to start autofilling.
5. Review the populated information carefully.
6. Make any necessary corrections manually before proceeding.

Use the **Stop** option whenever you need to interrupt an autofill operation.

> **Important:** Always review the information filled by the extension. Website layouts, field labels, and dropdown options may vary between employers. Autofilling does not guarantee that every field will be matched correctly.

## 🔒 Privacy & Security

- Profile data is managed through Chrome's local storage.
- User profile information should be kept private.
- Avoid committing personal information, passwords, API keys, or other sensitive data to GitHub.
- Always review application details before submitting them to an employer.

## ⚠️ Limitations

- The extension is designed for supported Workday career portals.
- Different employers may use different form configurations.
- Some searchable dropdowns and custom form controls may require additional handling.
- Certain fields may need manual input or verification.
- Successful autofilling depends on the structure and behavior of the application page.

## 🔮 Future Improvements

- Improve compatibility with more Workday application layouts.
- Enhance dropdown and searchable-field detection.
- Expand profile customization options.
- Improve field-matching accuracy.
- Add more robust error handling and autofill feedback.

## 🤝 Contributing

Contributions, suggestions, and bug reports are welcome!

1. Fork the repository.
2. Create a feature branch.
3. Make your changes.
4. Test the extension on supported Workday application pages.
5. Submit a Pull Request with a clear description of your changes.

## 📄 License

No license has been specified yet. Please contact the repository owner before reusing or distributing this project.

---

**Built to make repetitive job applications a little easier.** 🚀
