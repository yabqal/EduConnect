"""
models.py — Explicit SQLAlchemy 2.0 declarative models mirroring
the EF Core schema. Using quoted identifiers because EF generates
PascalCase column names in PostgreSQL.
"""
from sqlalchemy import Column, String, Float, Boolean, DateTime, Uuid
from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass


class Course(Base):
    __tablename__ = "Courses"

    CourseId     = Column(Uuid,    primary_key=True)
    Title        = Column(String,  nullable=False)
    Description  = Column(String,  default="")
    Category     = Column(String,  default="")
    Price        = Column(Float,   default=0.0)
    Mode         = Column(String,  nullable=False)
    CourseStatus = Column(String,  nullable=False)
    CreatedAt    = Column(DateTime)
    UpdatedAt    = Column(DateTime)


class Enrollment(Base):
    __tablename__ = "Enrollments"

    EnrollmentId     = Column(Uuid,     primary_key=True)
    LearnerId        = Column(Uuid,     nullable=False)
    CourseId         = Column(Uuid,     nullable=False)
    EnrollmentStatus = Column(String,   nullable=False)
    EnrolledAt       = Column(DateTime)
