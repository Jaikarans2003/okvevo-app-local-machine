# Certification notes

## What the app does

OkVevo is a desktop app for chatting with an AI agent on the customer's computer.
The agent can use the skills, tools, and bots the customer turns on, and it can use files on that computer.
The customer signs in at okvevo.com, which keeps the plan and credits. Chat and generated media go through the OkVevo service.

## runFullTrust

OkVevo needs runFullTrust because it is a desktop-bridge Win32 app that starts a local agent, reads and writes files the customer chooses, and runs local tools, which the AppContainer sandbox cannot host.
