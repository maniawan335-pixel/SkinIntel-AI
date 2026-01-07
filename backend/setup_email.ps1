# Email Configuration Script for Windows
# Run this script to set up email credentials for Django

Write-Host "=== Skin Intel Email Configuration ===" -ForegroundColor Cyan
Write-Host ""

# Prompt for email
$email = Read-Host "Enter your Gmail address (e.g., yourname@gmail.com)"

# Prompt for app password
Write-Host ""
Write-Host "Enter your Gmail App Password (16 characters, no spaces)" -ForegroundColor Yellow
Write-Host "Get it from: https://myaccount.google.com/apppasswords" -ForegroundColor Gray
$appPassword = Read-Host "App Password"

# Set environment variables for current session
$env:EMAIL_HOST_USER = $email
$env:EMAIL_HOST_PASSWORD = $appPassword

Write-Host ""
Write-Host "✓ Environment variables set for current session!" -ForegroundColor Green
Write-Host ""
Write-Host "EMAIL_HOST_USER = $email" -ForegroundColor Gray
Write-Host "EMAIL_HOST_PASSWORD = ****" -ForegroundColor Gray
Write-Host ""
Write-Host "Note: These variables are only set for this PowerShell session." -ForegroundColor Yellow
Write-Host "You'll need to run this script again if you close the terminal." -ForegroundColor Yellow
Write-Host ""
Write-Host "Now restart your Django server:" -ForegroundColor Cyan
Write-Host "  python manage.py runserver" -ForegroundColor White
Write-Host ""
