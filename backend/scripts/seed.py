import sys

sys.path.insert(0, "/var/www/html/eventManage/backend")

from datetime import date, time

from app.database import SessionLocal, engine, Base
from app.models import User, Event, Seat
from app.dependencies.auth import hash_password


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # Check if already seeded
        if db.query(User).first():
            print("Database already seeded. Skipping.")
            return

        # Create users
        admin = User(
            name="Admin User",
            email="admin@eventmanage.com",
            password_hash=hash_password("Admin123!"),
            role="super_admin",
        )
        user = User(
            name="Regular User",
            email="user@eventmanage.com",
            password_hash=hash_password("User123!"),
            role="user",
        )
        db.add_all([admin, user])
        db.flush()

        # Create events
        events_data = [
            {
                "title": "Summer Music Festival",
                "description": "A weekend of live music featuring top artists from around the world.",
                "location": "Central Park, New York",
                "event_date": date(2026, 7, 15),
                "event_time": time(18, 0),
                "category": "music",
                "status": "published",
                "created_by": admin.id,
            },
            {
                "title": "Tech Innovation Conference 2026",
                "description": "Explore the latest in AI, blockchain, and cloud computing.",
                "location": "Convention Center, San Francisco",
                "event_date": date(2026, 8, 20),
                "event_time": time(9, 0),
                "category": "technology",
                "status": "published",
                "created_by": admin.id,
            },
            {
                "title": "Championship League Finals",
                "description": "The ultimate showdown between the top two teams.",
                "location": "National Stadium, Chicago",
                "event_date": date(2026, 9, 10),
                "event_time": time(19, 30),
                "category": "sports",
                "status": "published",
                "created_by": admin.id,
            },
            {
                "title": "Stand-Up Comedy Night",
                "description": "An evening of laughs with award-winning comedians.",
                "location": "Laugh Factory, Los Angeles",
                "event_date": date(2026, 6, 5),
                "event_time": time(20, 0),
                "category": "comedy",
                "status": "published",
                "created_by": admin.id,
            },
            {
                "title": "Modern Art Exhibition",
                "description": "Featuring contemporary works from emerging artists worldwide.",
                "location": "Metropolitan Gallery, Boston",
                "event_date": date(2026, 10, 1),
                "event_time": time(10, 0),
                "category": "art",
                "status": "published",
                "created_by": admin.id,
            },
        ]

        seat_configs = [
            {"VIP": (50, 150.00), "Premium": (200, 75.00), "General": (500, 30.00)},
            {"VIP": (30, 200.00), "Premium": (100, 100.00), "General": (300, 50.00)},
            {"VIP": (100, 250.00), "Premium": (500, 120.00), "General": (2000, 45.00)},
            {"VIP": (20, 100.00), "Premium": (80, 50.00), "General": (200, 25.00)},
            {"VIP": (15, 80.00), "Premium": (50, 40.00), "General": (150, 20.00)},
        ]

        for event_data, seats in zip(events_data, seat_configs):
            event = Event(**event_data)
            db.add(event)
            db.flush()
            for category, (count, price) in seats.items():
                seat = Seat(
                    event_id=event.id,
                    category=category,
                    total_count=count,
                    available_count=count,
                    price=price,
                )
                db.add(seat)

        db.commit()
        print("Database seeded successfully!")
        print("Admin: admin@eventmanage.com / Admin123!")
        print("User: user@eventmanage.com / User123!")
    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
