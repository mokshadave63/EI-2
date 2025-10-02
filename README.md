# Console Chat (Server + Client)

This is a console-based real-time chat application for Node.js. It demonstrates OOP and design patterns (Singleton, Observer, Adapter).

How to run:

1) Start the server (Terminal A)
```
cd server
npm install
npm run build
npm run start
```
Server listens on ws://localhost:8080

2) Start a client (Terminal B)
```
cd client
npm install
npm run build
npm run start
```
Enter username and room ID when prompted.

3) Start another client (Terminal C) with same steps and same room ID.
