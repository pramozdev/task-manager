from sqlalchemy import Column, String
from database import Base

class TaskModel(Base):
    __tablename__ = "tasks"

    id = Column(String, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(String, nullable=True)
    status = Column(String, default="pending")
    priority = Column(String, default="medium")
    created_at = Column(String, nullable=False)
    updated_at = Column(String, nullable=True)
    due_date = Column(String, nullable=True)
