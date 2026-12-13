from app.services.persistence.supabase_client import (
    get_supabase_client,
)

def main():
    try:
        db = get_supabase_client()

        response = db.table("users").select(
            "clerk_user_id"
        ).limit(1).execute()

        print("SUPABASE CONNECTION SUCCESS!")
        print("Users table accessible.")

    except Exception as exc:
        print("SUPABASE CONNECTION FAILED:")
        print(str(exc))


if __name__ == "__main__":
    main()