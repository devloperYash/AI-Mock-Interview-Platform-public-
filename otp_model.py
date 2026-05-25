from extensions import db
from datetime import datetime, timedelta, timezone

class OTP(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    otp_code = db.Column(db.String(6), nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))
    expires_at = db.Column(db.DateTime, nullable=False)
    is_verified = db.Column(db.Boolean, default=False, nullable=False)

    def __init__(self, **kwargs):
        super(OTP, self).__init__(**kwargs)
        if not self.created_at:
            self.created_at = datetime.now(timezone.utc)
        self.expires_at = self.created_at + timedelta(minutes=10)

    def is_expired(self):
        # Make the naive datetime from DB timezone-aware (UTC) before comparing
        return datetime.now(timezone.utc) > self.expires_at.replace(tzinfo=timezone.utc)
