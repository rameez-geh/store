# User Journeys

## Authentication

1. A user signs in with their email and password.
2. The API validates the account and credentials.
3. The API issues an access token and rotating refresh cookie.
4. If `mustChangePassword` is set, the web app sends the user to the change-password screen before anything else.

## User administration

1. The SUPERADMIN creates roles and sets what each can do, then creates an Admin with an initial password.
2. The ADMIN signs in and must change the password.
3. The Admin creates users in any role below the Admin's hierarchy number, with initial passwords.
4. When someone forgets a password, their managing user resets it. They must change it at the next sign-in.
5. When someone leaves, their managing user deactivates them. All sessions end immediately.
