// Dados fictícios para demonstração; não representam itinerários oficiais.
window.NAVI_DEMO = {
  "stops": [
    {
      "id": "D01",
      "name": "Centro · exemplo 01",
      "latitude": -28.3887,
      "longitude": -53.914,
      "is_demo": true
    },
    {
      "id": "D02",
      "name": "Centro · exemplo 02",
      "latitude": -28.3858,
      "longitude": -53.9094,
      "is_demo": true
    },
    {
      "id": "D03",
      "name": "Setor Norte · exemplo 03",
      "latitude": -28.3787,
      "longitude": -53.9134,
      "is_demo": true
    },
    {
      "id": "D04",
      "name": "Setor Sul · exemplo 04",
      "latitude": -28.3991,
      "longitude": -53.9156,
      "is_demo": true
    },
    {
      "id": "D05",
      "name": "Setor Leste · exemplo 05",
      "latitude": -28.3884,
      "longitude": -53.9008,
      "is_demo": true
    },
    {
      "id": "D06",
      "name": "Setor Oeste · exemplo 06",
      "latitude": -28.3894,
      "longitude": -53.9287,
      "is_demo": true
    },
    {
      "id": "D07",
      "name": "Setor Sul · exemplo 07",
      "latitude": -28.4048,
      "longitude": -53.9208,
      "is_demo": true
    },
    {
      "id": "D08",
      "name": "Setor Norte · exemplo 08",
      "latitude": -28.3735,
      "longitude": -53.9075,
      "is_demo": true
    }
  ],
  "lines": [
    {
      "id": "demo-a",
      "code": "A",
      "name": "Centro — Norte",
      "color": "#175bb3",
      "is_demo": true
    },
    {
      "id": "demo-b",
      "code": "B",
      "name": "Centro — Sul",
      "color": "#157858",
      "is_demo": true
    },
    {
      "id": "demo-c",
      "code": "C",
      "name": "Leste — Oeste",
      "color": "#a24e15",
      "is_demo": true
    }
  ],
  "links": [
    {
      "line_id": "demo-a",
      "stop_id": "D01",
      "position": 1
    },
    {
      "line_id": "demo-a",
      "stop_id": "D02",
      "position": 2
    },
    {
      "line_id": "demo-a",
      "stop_id": "D03",
      "position": 3
    },
    {
      "line_id": "demo-a",
      "stop_id": "D08",
      "position": 4
    },
    {
      "line_id": "demo-b",
      "stop_id": "D01",
      "position": 1
    },
    {
      "line_id": "demo-b",
      "stop_id": "D04",
      "position": 2
    },
    {
      "line_id": "demo-b",
      "stop_id": "D07",
      "position": 3
    },
    {
      "line_id": "demo-c",
      "stop_id": "D05",
      "position": 1
    },
    {
      "line_id": "demo-c",
      "stop_id": "D02",
      "position": 2
    },
    {
      "line_id": "demo-c",
      "stop_id": "D01",
      "position": 3
    },
    {
      "line_id": "demo-c",
      "stop_id": "D06",
      "position": 4
    }
  ],
  "times": [
    {
      "line_id": "demo-a",
      "stop_id": "D01",
      "day_type": "daily",
      "departure_time": "07:04:00"
    },
    {
      "line_id": "demo-a",
      "stop_id": "D01",
      "day_type": "daily",
      "departure_time": "08:34:00"
    },
    {
      "line_id": "demo-a",
      "stop_id": "D01",
      "day_type": "daily",
      "departure_time": "11:34:00"
    },
    {
      "line_id": "demo-a",
      "stop_id": "D01",
      "day_type": "daily",
      "departure_time": "13:19:00"
    },
    {
      "line_id": "demo-a",
      "stop_id": "D01",
      "day_type": "daily",
      "departure_time": "17:34:00"
    },
    {
      "line_id": "demo-a",
      "stop_id": "D02",
      "day_type": "daily",
      "departure_time": "07:08:00"
    },
    {
      "line_id": "demo-a",
      "stop_id": "D02",
      "day_type": "daily",
      "departure_time": "08:38:00"
    },
    {
      "line_id": "demo-a",
      "stop_id": "D02",
      "day_type": "daily",
      "departure_time": "11:38:00"
    },
    {
      "line_id": "demo-a",
      "stop_id": "D02",
      "day_type": "daily",
      "departure_time": "13:23:00"
    },
    {
      "line_id": "demo-a",
      "stop_id": "D02",
      "day_type": "daily",
      "departure_time": "17:38:00"
    },
    {
      "line_id": "demo-a",
      "stop_id": "D03",
      "day_type": "daily",
      "departure_time": "07:12:00"
    },
    {
      "line_id": "demo-a",
      "stop_id": "D03",
      "day_type": "daily",
      "departure_time": "08:42:00"
    },
    {
      "line_id": "demo-a",
      "stop_id": "D03",
      "day_type": "daily",
      "departure_time": "11:42:00"
    },
    {
      "line_id": "demo-a",
      "stop_id": "D03",
      "day_type": "daily",
      "departure_time": "13:27:00"
    },
    {
      "line_id": "demo-a",
      "stop_id": "D03",
      "day_type": "daily",
      "departure_time": "17:42:00"
    },
    {
      "line_id": "demo-a",
      "stop_id": "D08",
      "day_type": "daily",
      "departure_time": "07:16:00"
    },
    {
      "line_id": "demo-a",
      "stop_id": "D08",
      "day_type": "daily",
      "departure_time": "08:46:00"
    },
    {
      "line_id": "demo-a",
      "stop_id": "D08",
      "day_type": "daily",
      "departure_time": "11:46:00"
    },
    {
      "line_id": "demo-a",
      "stop_id": "D08",
      "day_type": "daily",
      "departure_time": "13:31:00"
    },
    {
      "line_id": "demo-a",
      "stop_id": "D08",
      "day_type": "daily",
      "departure_time": "17:46:00"
    },
    {
      "line_id": "demo-b",
      "stop_id": "D01",
      "day_type": "daily",
      "departure_time": "07:04:00"
    },
    {
      "line_id": "demo-b",
      "stop_id": "D01",
      "day_type": "daily",
      "departure_time": "08:34:00"
    },
    {
      "line_id": "demo-b",
      "stop_id": "D01",
      "day_type": "daily",
      "departure_time": "11:34:00"
    },
    {
      "line_id": "demo-b",
      "stop_id": "D01",
      "day_type": "daily",
      "departure_time": "13:19:00"
    },
    {
      "line_id": "demo-b",
      "stop_id": "D01",
      "day_type": "daily",
      "departure_time": "17:34:00"
    },
    {
      "line_id": "demo-b",
      "stop_id": "D04",
      "day_type": "daily",
      "departure_time": "07:08:00"
    },
    {
      "line_id": "demo-b",
      "stop_id": "D04",
      "day_type": "daily",
      "departure_time": "08:38:00"
    },
    {
      "line_id": "demo-b",
      "stop_id": "D04",
      "day_type": "daily",
      "departure_time": "11:38:00"
    },
    {
      "line_id": "demo-b",
      "stop_id": "D04",
      "day_type": "daily",
      "departure_time": "13:23:00"
    },
    {
      "line_id": "demo-b",
      "stop_id": "D04",
      "day_type": "daily",
      "departure_time": "17:38:00"
    },
    {
      "line_id": "demo-b",
      "stop_id": "D07",
      "day_type": "daily",
      "departure_time": "07:12:00"
    },
    {
      "line_id": "demo-b",
      "stop_id": "D07",
      "day_type": "daily",
      "departure_time": "08:42:00"
    },
    {
      "line_id": "demo-b",
      "stop_id": "D07",
      "day_type": "daily",
      "departure_time": "11:42:00"
    },
    {
      "line_id": "demo-b",
      "stop_id": "D07",
      "day_type": "daily",
      "departure_time": "13:27:00"
    },
    {
      "line_id": "demo-b",
      "stop_id": "D07",
      "day_type": "daily",
      "departure_time": "17:42:00"
    },
    {
      "line_id": "demo-c",
      "stop_id": "D05",
      "day_type": "daily",
      "departure_time": "07:04:00"
    },
    {
      "line_id": "demo-c",
      "stop_id": "D05",
      "day_type": "daily",
      "departure_time": "08:34:00"
    },
    {
      "line_id": "demo-c",
      "stop_id": "D05",
      "day_type": "daily",
      "departure_time": "11:34:00"
    },
    {
      "line_id": "demo-c",
      "stop_id": "D05",
      "day_type": "daily",
      "departure_time": "13:19:00"
    },
    {
      "line_id": "demo-c",
      "stop_id": "D05",
      "day_type": "daily",
      "departure_time": "17:34:00"
    },
    {
      "line_id": "demo-c",
      "stop_id": "D02",
      "day_type": "daily",
      "departure_time": "07:08:00"
    },
    {
      "line_id": "demo-c",
      "stop_id": "D02",
      "day_type": "daily",
      "departure_time": "08:38:00"
    },
    {
      "line_id": "demo-c",
      "stop_id": "D02",
      "day_type": "daily",
      "departure_time": "11:38:00"
    },
    {
      "line_id": "demo-c",
      "stop_id": "D02",
      "day_type": "daily",
      "departure_time": "13:23:00"
    },
    {
      "line_id": "demo-c",
      "stop_id": "D02",
      "day_type": "daily",
      "departure_time": "17:38:00"
    },
    {
      "line_id": "demo-c",
      "stop_id": "D01",
      "day_type": "daily",
      "departure_time": "07:12:00"
    },
    {
      "line_id": "demo-c",
      "stop_id": "D01",
      "day_type": "daily",
      "departure_time": "08:42:00"
    },
    {
      "line_id": "demo-c",
      "stop_id": "D01",
      "day_type": "daily",
      "departure_time": "11:42:00"
    },
    {
      "line_id": "demo-c",
      "stop_id": "D01",
      "day_type": "daily",
      "departure_time": "13:27:00"
    },
    {
      "line_id": "demo-c",
      "stop_id": "D01",
      "day_type": "daily",
      "departure_time": "17:42:00"
    },
    {
      "line_id": "demo-c",
      "stop_id": "D06",
      "day_type": "daily",
      "departure_time": "07:16:00"
    },
    {
      "line_id": "demo-c",
      "stop_id": "D06",
      "day_type": "daily",
      "departure_time": "08:46:00"
    },
    {
      "line_id": "demo-c",
      "stop_id": "D06",
      "day_type": "daily",
      "departure_time": "11:46:00"
    },
    {
      "line_id": "demo-c",
      "stop_id": "D06",
      "day_type": "daily",
      "departure_time": "13:31:00"
    },
    {
      "line_id": "demo-c",
      "stop_id": "D06",
      "day_type": "daily",
      "departure_time": "17:46:00"
    }
  ]
};
