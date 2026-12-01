
# 🌊 OCEANOS
### Autonomous Surface Vehicle for Intelligent Water Quality Monitoring

<p align="center">
  <b>Monitor. Navigate. Analyse.</b>
</p>

OCEANOS is an autonomous surface vehicle (ASV) project designed for water quality monitoring, sensor-based data acquisition, vessel monitoring and intelligent environmental analysis.

Built under **Primauros**, OCEANOS combines embedded electronics, water-quality sensors, communication systems and a modern web-based monitoring platform to provide a unified system for aquatic environmental monitoring.

---

## 🚀 Project Overview

OCEANOS aims to develop a compact autonomous surface vehicle capable of collecting water-quality data and transmitting it to a digital monitoring platform.

The system integrates embedded hardware, sensor technologies, communication modules and software infrastructure to enable real-time monitoring and future autonomous navigation capabilities.

### Core Objectives

- 🌡️ Monitor water quality parameters.
- 📡 Transmit sensor data wirelessly.
- 📊 Visualise live telemetry through a web dashboard.
- 🧭 Support GPS-based vessel tracking and mission management.
- 🤖 Explore intelligent water-quality assessment.
- 🛥️ Develop an autonomous surface monitoring platform.

---

## 🧪 Water Quality Monitoring

OCEANOS currently focuses on monitoring the following parameters:

| Parameter | Sensor/Technology | Unit |
|---|---|---|
| Temperature | DS18B20 | °C |
| pH | pH Sensor | pH |
| Total Dissolved Solids | TDS Sensor | ppm |
| Turbidity | Turbidity Sensor | NTU |

The collected measurements are intended to support water-quality assessment, data visualisation and environmental monitoring.

---

## 🛠️ Technology Stack

### Embedded Hardware

- Arduino UNO Q
- ESP32
- ESP32-CAM
- GPS Module
- LoRa Communication
- Water Quality Sensors
- IMU Sensor
- Pump and control electronics

### Software Platform

| Component | Technology |
|---|---|
| Frontend | React |
| Programming Language | TypeScript |
| Frontend Tooling | Vite |
| Backend | FastAPI |
| Database | PostgreSQL |
| API | REST |
| Real-Time Communication | WebSocket |
| Data Visualisation | Interactive Charts |
| Serial Communication | Web Serial API |

---

## 🖥️ OCEANOS Web Platform

The OCEANOS web application is designed as a centralised vessel-monitoring and operations platform.

### Dashboard Modules

#### 1. Command Dashboard
Provides an overview of vessel status, water-quality readings, telemetry and operational information.

#### 2. Live Monitoring
Displays water-quality parameters and telemetry through live monitoring interfaces and graphs.

#### 3. Navigation & Missions
Designed for mission management, waypoint management and GPS-based navigation monitoring.

#### 4. Boat Control
Provides a dedicated interface for vessel-control operations and monitoring.

#### 5. Digital Twin
A digital representation of the vessel designed to reflect available sensor and operational data.

#### 6. Analytics & Reports
Provides historical data analysis, monitoring trends and report generation.

---

## 📡 System Architecture

```mermaid
flowchart TD
    A[Water Quality Sensors] --> B[ESP32]
    C[GPS & IMU] --> B
    B --> D[Wireless Communication]
    D --> E[Onboard Processing]
    E --> F[Telemetry Data]
    F --> G[OCEANOS Web Platform]
    G --> H[Live Monitoring]
    G --> I[Analytics]
    G --> J[Digital Twin]
    G --> K[Mission Management]
```

---

## 📁 Repository Structure

```text
OCEANOS/
│
├── backend/
│   ├── app/
│   ├── migrations/
│   └── ...
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── ...
│
├── docs/
│
└── README.md
```

*The repository structure may evolve during development.*

---

## ⚙️ Installation & Development

### Prerequisites

- Node.js
- Python
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Sidd2465/OCEANOS.git
cd OCEANOS
```

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

### 3. Backend Setup

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:

**macOS/Linux**

```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the backend:

```bash
uvicorn app.main:app --reload
```

---

## 🔬 Research Direction

OCEANOS is also being explored as a platform for research in:

- Water-quality assessment.
- Sensor-based environmental monitoring.
- Machine learning for water-quality classification.
- Explainable Artificial Intelligence (XAI).
- Resource-efficient environmental monitoring systems.
- Autonomous surface vehicles.

Research methodologies and experimental validation are under development.

---

## 🗺️ Development Roadmap

- [x] Water quality sensor integration
- [x] ESP32 communication development
- [x] LoRa communication testing
- [x] Frontend dashboard development
- [x] Authentication groundwork
- [x] PostgreSQL integration groundwork
- [ ] Complete backend integration
- [ ] Live telemetry pipeline
- [ ] Water quality assessment engine
- [ ] GPS integration with vessel telemetry
- [ ] Mission management integration
- [ ] Hardware control integration
- [ ] Digital Twin integration
- [ ] Analytics and report generation
- [ ] Autonomous navigation development
- [ ] Full system testing

---

## ⚠️ Disclaimer

OCEANOS is an engineering and research project under development.

Water-quality measurements and classifications generated by the system are intended for monitoring and research purposes. They should not independently be used to certify water as safe for drinking or other regulated uses.

---

## 👨‍💻 Project

Developed under **Primauros**.

OCEANOS — Autonomous Surface Vehicle for Intelligent Water Quality Monitoring.

---

<p align="center">
  🌊 <b>OCEANOS</b><br>
  <i>Intelligent Monitoring. Smarter Waters.</i>
</p>
