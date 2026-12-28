# Releasing a new version of the app

The website offers the installer as an asset of a GitHub Release in **this** repository. The repository must be public,
otherwise visitors cannot download it. Never commit the installer, and never link to the app's own repository.

The examples use version 2.0.0.

1. **Build the installer.** In the repository of the app, set the version in `package.json`, then:

   ```powershell
   npm ci
   npm test
   npm run dist
   ```

   The result is `dist\HypnoticHusky-Setup-2.0.0.exe`. Install it once and check that it starts.

2. **Get its size and hash:**

   ```powershell
   Get-Item dist\HypnoticHusky-Setup-2.0.0.exe | Select-Object Length
   Get-FileHash dist\HypnoticHusky-Setup-2.0.0.exe -Algorithm SHA256
   ```

   Do not build again afterwards. Every build has another hash.

3. **Create the release** with exactly this file. The tag is `v` and the version. In the folder of this repository:

   ```powershell
   gh release create v2.0.0 C:\path\to\HypnoticHusky-Setup-2.0.0.exe --title "HypnoticHusky 2.0.0" --notes "What is new"
   ```

4. **Check the published file.** Download it from the release page and compare its hash with step 2.

5. **Update `release` in `site.config.js`:** `published: true`, `version`, `date` (like `2027-01-31`), `bytes` and `sha256`.
   The build stops when something is missing. For the first release this also replaces "coming soon".

6. **Test and publish the site:** `npm run lint`, `npm run build`, `npm test`, then merge into `main`. Click the download
   button on the live page once.

Release first, website second: otherwise the button leads nowhere for a while.
