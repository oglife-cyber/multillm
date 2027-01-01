MultiLLM for Windows: one API for many free AI providers, with a dashboard. No Node.js or installation needed.

## Setup

1. Download **Multillm.exe** below (64-bit Windows 10 or 11).
2. Double-click it. The file is not signed, so Windows may show "Windows protected your PC": click **More info**, then **Run anyway**.
3. A black window starts the server, and the app opens in its own window. If it doesn't, open http://localhost:3001.
4. Create your account (email and a password of 8+ characters). This login stays on your PC.
5. Open **Keys** and add at least one provider key (for example a free key from Groq or Google AI Studio).
6. Open **Playground** and send a message.

Keep the black window open while you use it. Close it to stop MultiLLM.

## Use it from your own apps

- Base URL: `http://localhost:3001/v1`
- API key: your `multillm-...` key from the Keys page
- Model: `auto`, `auto:smart`, `auto:basic`, `auto:medium`, `auto:reliable`, or a model ID

## Your data

Everything is stored in `%LOCALAPPDATA%\MultiLLM\data`. Back up that folder, including `encryption.key`.

## Notes

- Only this computer can connect.
- Some image features are not included in this build. Text chat is.
- Based on [freellmapi](https://github.com/tashfeenahmed/freellmapi) by Tashfeen Ahmed (MIT).
