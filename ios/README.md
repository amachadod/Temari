# Temari for iPhone

A small native app around `../v5`: it carries every file inside, so it works with no connection, and adds what only the phone can give: touch feedback, the iOS share sheet, the microphone and camera permissions, and a screen that stays awake while it plays.

- `project.yml` makes the Xcode project (`brew install xcodegen && cd ios && xcodegen`).
- No Mac needed: `.github/workflows/ios.yml` builds it on GitHub's machines. **Check** builds and plays it in a simulator; **release** signs it and sends it to App Store Connect.

## To send a version
1. In App Store Connect > Users and Access > Integrations, create a Team API key with the Admin role and download the `.p8` file.
2. In GitHub > Settings > Secrets and variables > Actions, add `ASC_KEY_P8` (the text of the file), `ASC_KEY_ID`, `ASC_ISSUER_ID` and `APPLE_TEAM_ID`.
3. In App Store Connect, create the app with bundle ID `com.albertomachado.temari`.
4. GitHub > Actions > iPhone app > Run workflow, tick **upload**. It appears in TestFlight after Apple processes it.

Change `MARKETING_VERSION` in `project.yml` for each new version.
