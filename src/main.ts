import "./style.css";

type MachineStatus = {
  machineId: string;
  status: "running" | "idle" | "error";
  temperature: number;
  speed: number;
  updatedAt: string;
};

type ServerMessage =
  | {
      type: "welcome";
      payload: {
        message: string;
      };
    }
  | {
      type: "machine_status";
      payload: MachineStatus;
    }
  | {
      type: "error";
      payload: {
        message: string;
      };
    };

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("Element #app tidak ditemukan");
}

let socket: WebSocket | null = null;
let latestMachineStatus: MachineStatus | null = null;
let connectionStatus = "Disconnected";

app.innerHTML = `
  <main class="container">
    <h1>Realtime Machine Dashboard</h1>

    <label>
      WebSocket URL
      <input id="urlInput" value="ws://localhost:8080" />
    </label>

    <div class="buttons">
      <button id="connectBtn">Connect</button>
      <button id="disconnectBtn">Disconnect</button>
    </div>

    <section class="status-card">
      <h2>Connection</h2>
      <p id="connectionStatus">Disconnected</p>
    </section>

    <section class="status-card">
      <h2>Machine Status</h2>

      <div class="grid">
        <div>
          <span>Machine ID</span>
          <strong id="machineId">-</strong>
        </div>

        <div>
          <span>Status</span>
          <strong id="machineStatus">-</strong>
        </div>

        <div>
          <span>Temperature</span>
          <strong id="temperature">-</strong>
        </div>

        <div>
          <span>Speed</span>
          <strong id="speed">-</strong>
        </div>

        <div>
          <span>Updated At</span>
          <strong id="updatedAt">-</strong>
        </div>
      </div>
    </section>

    <h2>Log</h2>
    <pre id="logBox"></pre>
  </main>
`;

const urlInput = document.querySelector<HTMLInputElement>("#urlInput");
const connectBtn = document.querySelector<HTMLButtonElement>("#connectBtn");
const disconnectBtn = document.querySelector<HTMLButtonElement>("#disconnectBtn");
const connectionStatusEl = document.querySelector<HTMLParagraphElement>("#connectionStatus");
const machineIdEl = document.querySelector<HTMLElement>("#machineId");
const machineStatusEl = document.querySelector<HTMLElement>("#machineStatus");
const temperatureEl = document.querySelector<HTMLElement>("#temperature");
const speedEl = document.querySelector<HTMLElement>("#speed");
const updatedAtEl = document.querySelector<HTMLElement>("#updatedAt");
const logBox = document.querySelector<HTMLPreElement>("#logBox");

if (
  !urlInput ||
  !connectBtn ||
  !disconnectBtn ||
  !connectionStatusEl ||
  !machineIdEl ||
  !machineStatusEl ||
  !temperatureEl ||
  !speedEl ||
  !updatedAtEl ||
  !logBox
) {
  throw new Error("Ada element UI yang tidak ditemukan");
}

function log(message: string): void {
  const time = new Date().toLocaleTimeString();
  logBox.textContent += `[${time}] ${message}\n`;
  logBox.scrollTop = logBox.scrollHeight;
}

function render(): void {
  connectionStatusEl.textContent = connectionStatus;

  if (!latestMachineStatus) {
    machineIdEl.textContent = "-";
    machineStatusEl.textContent = "-";
    temperatureEl.textContent = "-";
    speedEl.textContent = "-";
    updatedAtEl.textContent = "-";
    return;
  }

  machineIdEl.textContent = latestMachineStatus.machineId;
  machineStatusEl.textContent = latestMachineStatus.status;
  temperatureEl.textContent = `${latestMachineStatus.temperature} °C`;
  speedEl.textContent = `${latestMachineStatus.speed} RPM`;
  updatedAtEl.textContent = new Date(latestMachineStatus.updatedAt).toLocaleString();
}

function isServerMessage(data: unknown): data is ServerMessage {
  if (typeof data !== "object" || data === null) {
    return false;
  }

  if (!("type" in data)) {
    return false;
  }

  return typeof data.type === "string";
}

function handleServerMessage(message: ServerMessage): void {
  switch (message.type) {
    case "welcome": {
      log(`Welcome: ${message.payload.message}`);
      break;
    }

    case "machine_status": {
      latestMachineStatus = message.payload;
      log(`Machine status updated: ${message.payload.status}`);
      render();
      break;
    }

    case "error": {
      log(`Server error: ${message.payload.message}`);
      break;
    }

    default: {
      const unknownMessage: never = message;
      log(`Unknown message: ${JSON.stringify(unknownMessage)}`);
    }
  }
}

function connect(): void {
  if (socket && socket.readyState === WebSocket.OPEN) {
    log("WebSocket sudah connected.");
    return;
  }

  const url = urlInput.value.trim();

  if (!url) {
    log("URL WebSocket tidak boleh kosong.");
    return;
  }

  socket = new WebSocket(url);

  connectionStatus = "Connecting";
  render();

  log(`Mencoba connect ke ${url}`);

  socket.onopen = () => {
    connectionStatus = "Connected";
    render();
    log("Connected.");
  };

  socket.onmessage = (event: MessageEvent) => {
    try {
      const parsedData: unknown = JSON.parse(event.data);

      if (!isServerMessage(parsedData)) {
        log(`Invalid message format: ${event.data}`);
        return;
      }

      handleServerMessage(parsedData);
    } catch {
      log(`Gagal parse JSON: ${event.data}`);
    }
  };

  socket.onerror = () => {
    connectionStatus = "Error";
    render();
    log("WebSocket error.");
  };

  socket.onclose = (event: CloseEvent) => {
    connectionStatus = "Disconnected";
    render();
    log(`Disconnected. Code: ${event.code}, Reason: ${event.reason || "-"}`);
  };
}

function disconnect(): void {
  if (!socket) {
    log("Belum ada koneksi.");
    return;
  }

  socket.close();
  socket = null;

  connectionStatus = "Disconnected";
  render();

  log("Menutup koneksi.");
}

connectBtn.addEventListener("click", connect);
disconnectBtn.addEventListener("click", disconnect);

render();