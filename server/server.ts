import { WebSocketServer, WebSocket } from "ws";

const PORT = 8080;

const wss = new WebSocketServer({ port: PORT });

console.log(`WebSocket server berjalan di ws://localhost:${PORT}`);

type MachineStatus = {
  machineId: string;
  status: "running" | "idle" | "error";
  temperature: number;
  speed: number;
  updatedAt: string;
};

function createMachineStatus(): MachineStatus {
  const statuses: MachineStatus["status"][] = ["running", "idle", "error"];

  return {
    machineId: "MCH-001",
    status: statuses[Math.floor(Math.random() * statuses.length)],
    temperature: Number((60 + Math.random() * 30).toFixed(1)),
    speed: Math.floor(800 + Math.random() * 800),
    updatedAt: new Date().toISOString(),
  };
}

function sendJson(socket: WebSocket, data: unknown): void {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(data));
  }
}

wss.on("connection", (socket: WebSocket) => {
  console.log("Client connected");

  sendJson(socket, {
    type: "welcome",
    payload: {
      message: "Terhubung ke WebSocket publisher server",
    },
  });

  const intervalId = setInterval(() => {
    const machineStatus = createMachineStatus();

    sendJson(socket, {
      type: "machine_status",
      payload: machineStatus,
    });

    console.log("Published:", machineStatus);
  }, 2000);

  socket.on("message", (data) => {
    console.log("Message from client:", data.toString());
  });

  socket.on("close", () => {
    clearInterval(intervalId);
    console.log("Client disconnected");
  });

  socket.on("error", (error) => {
    clearInterval(intervalId);
    console.error("WebSocket error:", error);
  });
});