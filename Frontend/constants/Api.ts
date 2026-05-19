import axios from 'axios';

export const BASE_URL = 'http://192.168.100.217:8000/api';

export const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});
