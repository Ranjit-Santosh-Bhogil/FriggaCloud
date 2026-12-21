#!/usr/bin/env bash
set -u

BASE_URL="${API_BASE_URL:-http://localhost:5000}"
API_URL="${BASE_URL}/api/applications"

PASS_COUNT=0
FAIL_COUNT=0
CREATED_IDS=()

cleanup() {
  if [ "${#CREATED_IDS[@]}" -gt 0 ]; then
    echo ""
    echo "Cleaning up test records..."
    for id in "${CREATED_IDS[@]}"; do
      if [ -n "$id" ]; then
        curl -s -o /dev/null -X DELETE "${API_URL}/${id}" || true
      fi
    done
  fi
}

trap cleanup EXIT

extract_id() {
  node -e "
    const fs = require('fs');
    try {
      const data = JSON.parse(fs.readFileSync(0, 'utf8'));
      if (data && data._id) console.log(data._id);
    } catch {}
  "
}

check_status() {
  local name="$1"
  local expected="$2"
  local actual="$3"
  local body="$4"

  if [ "$actual" = "$expected" ]; then
    echo "[PASS] ${name} (HTTP ${actual})"
    PASS_COUNT=$((PASS_COUNT + 1))
  else
    echo "[FAIL] ${name} (expected HTTP ${expected}, got HTTP ${actual})"
    if [ -n "$body" ]; then
      echo "       Response: ${body}"
    fi
    FAIL_COUNT=$((FAIL_COUNT + 1))
  fi
}

echo "Running Placement Tracker API tests against ${BASE_URL}"
echo "--------------------------------------------------------"

BODY_FILE=$(mktemp)
trap 'rm -f "$BODY_FILE"; cleanup' EXIT

# 1. Health check
STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" "${BASE_URL}/health")
check_status "GET /health" "200" "$STATUS" "$(cat "$BODY_FILE")"

# 2. List applications
STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" "${API_URL}")
check_status "GET /api/applications" "200" "$STATUS" "$(cat "$BODY_FILE")"

# 3. Filter by status
STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" "${API_URL}?status=Applied")
check_status "GET /api/applications?status=Applied" "200" "$STATUS" "$(cat "$BODY_FILE")"

# 4. Invalid status filter -> 400
STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" "${API_URL}?status=Unknown")
check_status "GET /api/applications?status=Unknown" "400" "$STATUS" "$(cat "$BODY_FILE")"

# 5. Repeated status query param -> 400
STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" "${API_URL}?status=Applied&status=OA")
check_status "GET /api/applications with repeated status" "400" "$STATUS" "$(cat "$BODY_FILE")"

# 5b. Repeated q query param -> 400
STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" "${API_URL}?q=a&q=b")
check_status "GET /api/applications with repeated q" "400" "$STATUS" "$(cat "$BODY_FILE")"

# 5c. Unknown query param -> 400
STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" "${API_URL}?foo=bar")
check_status "GET /api/applications with unknown param" "400" "$STATUS" "$(cat "$BODY_FILE")"

# 6. Create valid record (with C++ in role to test regex-safe search)
STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" \
  -X POST "${API_URL}" \
  -H "Content-Type: application/json" \
  -d '{"company":"__TestCorp__","role":"C++ Systems Intern","status":"Applied","platform":"LinkedIn","notes":"API test record"}')
CREATED_BODY=$(cat "$BODY_FILE")
check_status "POST /api/applications (valid)" "201" "$STATUS" "$CREATED_BODY"
CREATED_ID=$(printf '%s' "$CREATED_BODY" | extract_id)
if [ -n "$CREATED_ID" ]; then
  CREATED_IDS+=("$CREATED_ID")
fi

# 7. Search including regex metacharacters (c++) -> 200 and matches created record
STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" "${API_URL}?q=c%2B%2B")
SEARCH_BODY=$(cat "$BODY_FILE")
check_status "GET /api/applications?q=c%2B%2B" "200" "$STATUS" "$SEARCH_BODY"
if [ -n "$CREATED_ID" ] && [ "$STATUS" = "200" ]; then
  MATCHED=$(printf '%s' "$SEARCH_BODY" | node -e "
    const fs = require('fs');
    try {
      const list = JSON.parse(fs.readFileSync(0, 'utf8'));
      console.log(Array.isArray(list) && list.some((r) => r._id === process.argv[1]) ? 'yes' : 'no');
    } catch { console.log('no'); }
  " "$CREATED_ID")
  if [ "$MATCHED" = "yes" ]; then
    echo "[PASS] Search c++ returned created __TestCorp__ record"
    PASS_COUNT=$((PASS_COUNT + 1))
  else
    echo "[FAIL] Search c++ did not contain created record ${CREATED_ID}"
    FAIL_COUNT=$((FAIL_COUNT + 1))
  fi
fi

# 7b. Company maxlength overflow (>120 chars) -> 400
LONG_COMPANY=$(node -e "console.log('A'.repeat(121))")
STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" \
  -X POST "${API_URL}" \
  -H "Content-Type: application/json" \
  -d "{\"company\":\"${LONG_COMPANY}\",\"role\":\"Engineer\"}")
check_status "POST /api/applications (company > 120 chars)" "400" "$STATUS" "$(cat "$BODY_FILE")"

# 7c. Notes maxlength overflow (>500 chars) -> 400
LONG_NOTES=$(node -e "console.log('N'.repeat(501))")
STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" \
  -X POST "${API_URL}" \
  -H "Content-Type: application/json" \
  -d "{\"company\":\"TestCorp\",\"role\":\"Engineer\",\"notes\":\"${LONG_NOTES}\"}")
check_status "POST /api/applications (notes > 500 chars)" "400" "$STATUS" "$(cat "$BODY_FILE")"

# 8. Empty company -> 400
STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" \
  -X POST "${API_URL}" \
  -H "Content-Type: application/json" \
  -d '{"company":"   ","role":"Software Engineer"}')
check_status "POST /api/applications (empty company)" "400" "$STATUS" "$(cat "$BODY_FILE")"

# 9. Empty role -> 400
STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" \
  -X POST "${API_URL}" \
  -H "Content-Type: application/json" \
  -d '{"company":"TestCorp","role":"   "}')
check_status "POST /api/applications (empty role)" "400" "$STATUS" "$(cat "$BODY_FILE")"

# 10. Bad status -> 400
STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" \
  -X POST "${API_URL}" \
  -H "Content-Type: application/json" \
  -d '{"company":"TestCorp","role":"Engineer","status":"Hired"}')
check_status "POST /api/applications (bad status)" "400" "$STATUS" "$(cat "$BODY_FILE")"

# 11. Non-string field value -> 400
STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" \
  -X POST "${API_URL}" \
  -H "Content-Type: application/json" \
  -d '{"company":12345,"role":"Engineer"}')
check_status "POST /api/applications (non-string field)" "400" "$STATUS" "$(cat "$BODY_FILE")"

# 12. Malformed JSON -> 400
STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" \
  -X POST "${API_URL}" \
  -H "Content-Type: application/json" \
  -d '{"company": broken json')
check_status "POST /api/applications (malformed JSON)" "400" "$STATUS" "$(cat "$BODY_FILE")"

# 13. Valid update -> 200
if [ -n "$CREATED_ID" ]; then
  STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" \
    -X PATCH "${API_URL}/${CREATED_ID}" \
    -H "Content-Type: application/json" \
    -d '{"status":"OA","notes":""}')
  check_status "PATCH /api/applications/:id (valid update & clear notes)" "200" "$STATUS" "$(cat "$BODY_FILE")"

  # 14. Empty update -> 400
  STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" \
    -X PATCH "${API_URL}/${CREATED_ID}" \
    -H "Content-Type: application/json" \
    -d '{}')
  check_status "PATCH /api/applications/:id (empty update)" "400" "$STATUS" "$(cat "$BODY_FILE")"
else
  check_status "PATCH /api/applications/:id (valid update & clear notes)" "200" "SKIP" "Create failed"
  check_status "PATCH /api/applications/:id (empty update)" "400" "SKIP" "Create failed"
fi

# 15. Invalid ObjectId -> 400
STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" \
  -X PATCH "${API_URL}/not-an-object-id" \
  -H "Content-Type: application/json" \
  -d '{"status":"OA"}')
check_status "PATCH /api/applications/:id (invalid ObjectId)" "400" "$STATUS" "$(cat "$BODY_FILE")"

STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" \
  -X DELETE "${API_URL}/not-an-object-id")
check_status "DELETE /api/applications/:id (invalid ObjectId)" "400" "$STATUS" "$(cat "$BODY_FILE")"

# 16. Non-existent ObjectId -> 404
MISSING_ID="000000000000000000000000"
STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" \
  -X PATCH "${API_URL}/${MISSING_ID}" \
  -H "Content-Type: application/json" \
  -d '{"status":"Offer"}')
check_status "PATCH /api/applications/:id (non-existent ObjectId)" "404" "$STATUS" "$(cat "$BODY_FILE")"

STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" \
  -X DELETE "${API_URL}/${MISSING_ID}")
check_status "DELETE /api/applications/:id (non-existent ObjectId)" "404" "$STATUS" "$(cat "$BODY_FILE")"

# 17. Unknown route -> 404
STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" "${BASE_URL}/api/unknown-route")
check_status "GET /api/unknown-route" "404" "$STATUS" "$(cat "$BODY_FILE")"

# 18. Delete existing record -> 200
if [ -n "$CREATED_ID" ]; then
  STATUS=$(curl -s -o "$BODY_FILE" -w "%{http_code}" \
    -X DELETE "${API_URL}/${CREATED_ID}")
  check_status "DELETE /api/applications/:id (existing record)" "200" "$STATUS" "$(cat "$BODY_FILE")"
  if [ "$STATUS" = "200" ]; then
    CREATED_IDS=()
  fi
else
  check_status "DELETE /api/applications/:id (existing record)" "200" "SKIP" "Create failed"
fi

echo "--------------------------------------------------------"
echo "Passed: ${PASS_COUNT} | Failed: ${FAIL_COUNT}"

if [ "$FAIL_COUNT" -ne 0 ]; then
  exit 1
fi
