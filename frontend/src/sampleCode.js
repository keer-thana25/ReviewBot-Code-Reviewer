// Deliberate sample code with known problems — used as the demo starting point.
// Problems: unused import, eval on user input, hardcoded password, bare except.
export const SAMPLE_CODE = `import os
import json  # unused import - never used below

# Hardcoded database password (security issue)
DB_PASSWORD = "supersecret123"

def authenticate(username, password):
    if username == "admin" and password == DB_PASSWORD:
        return True
    return False

def calculate(user_expression):
    # Dangerous: eval executes arbitrary code from user input
    result = eval(user_expression)
    return result

def load_config(filepath):
    try:
        with open(filepath) as f:
            return json.load(f)
    except:  # bare except - catches everything including KeyboardInterrupt
        return {}

def process_items(items):
    results = []
    for i in range(len(items)):   # style: prefer enumerate()
        item = items[i]
        results.append(item * 2)
    return results

if __name__ == "__main__":
    expr = input("Enter expression: ")
    print(calculate(expr))
`
