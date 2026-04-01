# database/db.py
import mysql.connector
from flask import g
import os

def get_db():
    if 'db' not in g:
        g.db = mysql.connector.connect(
            host="localhost",
            user="root",
            password="123123123",
            database="musicgen",
            raise_on_warnings=True
        )
        g.db.autocommit = False
    return g.db

def close_db(e=None):
    db = g.pop('db', None)
    if db is not None:
        db.close()

