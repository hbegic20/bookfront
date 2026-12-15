import json
import os
import sys

from supabase import create_client

from app.tools.opening_hours import get_opening_hours

client = create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_ANON_KEY"])
slug = sys.argv[1] if len(sys.argv) > 1 else "msdesign"
print(json.dumps(get_opening_hours(client, slug), indent=2, ensure_ascii=False))
