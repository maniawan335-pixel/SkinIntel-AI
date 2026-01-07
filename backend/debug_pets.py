
import requests

try:
    # Use the email that likely has pets. I saw 'abc@gmail.com' in the logs earlier.
    response = requests.get('http://127.0.0.1:8000/api/pets/?email=abc@gmail.com')
    print(response.status_code)
    print(response.json())
except Exception as e:
    print(e)
