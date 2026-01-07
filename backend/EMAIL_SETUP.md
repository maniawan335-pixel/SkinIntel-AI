# Gmail Email Configuration Guide

## Quick Setup

To send real verification emails, you need to configure Gmail SMTP with your credentials.

### Step 1: Get Gmail App Password

1. Go to your Google Account: https://myaccount.google.com/
2. Navigate to **Security** → **2-Step Verification** (enable if not already)
3. Scroll down to **App passwords**
4. Click **App passwords**
5. Select **Mail** and **Windows Computer** (or Other)
6. Click **Generate**
7. Copy the 16-character password (e.g., `abcd efgh ijkl mnop`)

### Step 2: Set Environment Variables

**Windows (PowerShell):**
```powershell
$env:EMAIL_HOST_USER="your-email@gmail.com"
$env:EMAIL_HOST_PASSWORD="your-app-password"
```

**Windows (Command Prompt):**
```cmd
set EMAIL_HOST_USER=your-email@gmail.com
set EMAIL_HOST_PASSWORD=your-app-password
```

**Or create a `.env` file** in the backend directory:
```
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=abcdefghijklmnop
```

Then install `python-decouple`:
```bash
pip install python-decouple
```

And update `settings.py`:
```python
from decouple import config
EMAIL_HOST_USER = config('EMAIL_HOST_USER')
EMAIL_HOST_PASSWORD = config('EMAIL_HOST_PASSWORD')
```

### Step 3: Restart Django Server

After setting environment variables, restart the Django server:
```bash
python manage.py runserver
```

## Testing

1. Create a new account with a real email address
2. Check that email inbox for verification email
3. Click the verification link
4. Verify and login

## Troubleshooting

**Error: "SMTPAuthenticationError"**
- Make sure 2-Step Verification is enabled
- Use App Password, not your regular Gmail password
- Check that environment variables are set correctly

**Error: "Connection refused"**
- Check internet connection
- Verify Gmail SMTP settings (smtp.gmail.com:587)

**Emails not arriving:**
- Check spam/junk folder
- Verify the recipient email is correct
- Check Django console for error messages

## Alternative: Use Console Backend for Testing

If you want to test without sending real emails, uncomment this line in `settings.py`:

```python
EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'
```

Emails will print to the console instead of being sent.
