const express = require('express')
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')
const path = require('path')

const app = express()
app.use(express.json())

const dbPath = path.join(__dirname, 'todoApplication.db')

let db = null

const initilizeDbAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })
    app.listen(3000, () => {
      console.log('http://localhost:3000/')
    })
  } catch (e) {
    console.log(`Message ${e.message}`)
    process.exit(1)
  }
}

const convertServerDb = dbObject => {
  return {
    id: dbObject.id,
    todo: dbObject.todo,
    priority: dbObject.priority,
    status: dbObject.status,
  }
}

app.get('/todos/', async (request, response) => {
  const {search_q = '', priority, status} = request.query
  let query = ''
  let result

  if (priority && status) {
    query = `SELECT * FROM todo WHERE priority = ? AND status = ?`
    result = await db.all(query, [priority, status])
  } else if (priority) {
    query = `SELECT * FROM todo WHERE priority = ?`
    result = await db.all(query, [priority])
  } else if (status) {
    query = `SELECT * FROM todo WHERE status = ?`
    result = await db.all(query, [status])
  } else {
    query = `SELECT * FROM todo WHERE todo LIKE ?`
    result = await db.all(query, [`%${search_q}%`])
  }

  response.send(result.map(convertServerDb))
})

app.get('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params
  const selectQuery = `SELECT * FROM todo WHERE id = ?`
  const dbObject = await db.get(selectQuery, [todoId])
  response.send(convertServerDb(dbObject))
})

app.post('/todos/', async (request, response) => {
  const {id, todo, priority, status} = request.body
  const insertQuery = `
    INSERT INTO todo (id, todo, priority, status)
    VALUES (?, ?, ?, ?);
  `
  await db.run(insertQuery, [id, todo, priority, status])
  response.send('Todo Successfully Added')
})

app.put('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params
  const {priority, todo, status} = request.body

  let querys = ''
  let res

  if (priority) {
    querys = `UPDATE todo SET
    priority = ?
    WHERE id = ?`
    res = await db.run(querys, [priority, todoId])
    response.send('Priority Updated')
  } else if (status) {
    querys = `UPDATE todo SET
    status = ?
    WHERE id = ?`
    res = await db.run(querys, [status, todoId])
    response.send('Status Updated')
  } else if (todo) {
    querys = `UPDATE todo SET
    todo = ?
    WHERE id = ?`
    res = await db.run(querys, [todo, todoId])
    response.send('Todo Updated')
  }
})

app.delete('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params

  const queryParameter = `DELETE from todo where id = ?`
  const result = await db.run(queryParameter, [todoId])
  response.send('Todo Deleted')
})

initilizeDbAndServer()
module.exports = app
