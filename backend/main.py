from fastapi import FastAPI,Response,status
import sqlite3
from pydantic import BaseModel

app=FastAPI(title="AI Hiring Platform")
jobs=[]

def get_connection():
    connection=sqlite3.connect("jobs.db")
    connection.row_factory=sqlite3.Row
    return connection

def create_table():
    connection=get_connection()
    connection.execute(
        """
        CREATE TABLE IF NOT EXISTS jobs(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            desc TEXT,
            skills TEXT
        )
        """
    )
    connection.commit()
    connection.close()

create_table()

class Job(BaseModel): 
    name:str
    desc:str
    skills:str

@app.get("/jobs")
def home():
    connection=get_connection()
    jobs=connection.execute("SELECT * FROM jobs").fetchall()
    connection.close()
    return {"Jobs": [dict(job) for job in jobs]}


@app.post("/jobs")
def create_jobs(job:Job):
    connection=get_connection()
    pointer=connection.execute(
        "INSERT INTO jobs(name,desc,skills) VALUES(?,?,?)",
        (job.name,job.desc,job.skills)
    )
    new_id = pointer.lastrowid
    connection.commit()
    connection.close()
    return { 
    "id": new_id,
    "Job": job
}

@app.put("/jobs/{id}")
def update_jobs(id:int,job:Job,response:Response):
    connection=get_connection()
    pointer=connection.execute(
        "UPDATE jobs SET name=?,desc=?,skills=? WHERE id=?",
        (job.name,job.desc,job.skills,id)
    )
    connection.commit()
    connection.close()

    if pointer.rowcount==0:
        response.status_code=status.HTTP_404_NOT_FOUND
        return{"message":"Job not found"}
    return{"message":"Updated jobs"}

@app.delete("/jobs/{id}")
def delete_jobs(id:int,response:Response):
    connection=get_connection()
    pointer = connection.execute(
    "DELETE FROM jobs WHERE id=?",
    (id,)
)
    connection.commit()
    connection.close()

    if pointer.rowcount==0:
        response.status_code=status.HTTP_404_NOT_FOUND
        return{"message":"Job not found"}
    return{"message":"Job deleted"}


