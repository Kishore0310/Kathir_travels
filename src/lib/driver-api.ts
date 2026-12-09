import type { Driver, DriverDashboardData, DriverTrip } from './driver-types'
import { demoDashboard, demoLocation, demoLogout, demoMe, demoOnline, demoOtp, demoProblem, demoTripAction, demoVerifyOtp } from './driver-mock-service'
const base=process.env.NEXT_PUBLIC_API_BASE_URL
async function request<T>(path:string,init?:RequestInit):Promise<T>{const response=await fetch(`${base}${path}`,{...init,credentials:'include',headers:{'Content-Type':'application/json',...init?.headers}});if(response.status===401||response.status===403)throw new Error(response.status===403?'This account is not approved for the driver portal.':'Your driver session has expired. Sign in again.');if(!response.ok)throw new Error('We could not complete that action. Please retry.');if(response.status===204)return undefined as T;return response.json()}
// Real sessions are backend-managed, HttpOnly cookies. Demo auth stays in sessionStorage only.
export const driverApi={
  login:(identifier:string,password:string)=>request<{authenticated:boolean}>('/driver/auth/login',{method:'POST',body:JSON.stringify({identifier,password})}),
  requestOtp:(phone:string):Promise<{challengeId:string;destination:string;devCode?:string}>=>base?request<{challengeId:string;destination:string;devCode?:string}>('/driver/auth/otp',{method:'POST',body:JSON.stringify({phone})}):demoOtp(phone),
  verifyOtp:(challengeId:string,code:string)=>base?request<{authenticated:boolean}>('/driver/auth/otp/verify',{method:'POST',body:JSON.stringify({challengeId,code})}):demoVerifyOtp(code),
  me:()=>base?request<Driver>('/driver/me'):demoMe(),
  logout:()=>base?request<void>('/driver/auth/logout',{method:'POST'}):demoLogout(),
  dashboard:()=>base?request<DriverDashboardData>('/driver/dashboard'):demoDashboard(),
  setOnline:(online:boolean)=>base?request<{online:boolean}>('/driver/me/availability',{method:'PATCH',body:JSON.stringify({online})}):demoOnline(online),
  tripAction:(id:string,status:DriverTrip['status'])=>base?request<DriverTrip>(`/driver/trips/${encodeURIComponent(id)}/status`,{method:'PATCH',body:JSON.stringify({status})}):demoTripAction(id,status),
  sendLocation:(coords:{latitude:number;longitude:number;accuracy:number;capturedAt:string})=>base?request<{receivedAt:string}>('/driver/location',{method:'POST',body:JSON.stringify(coords)}):demoLocation(),
  reportProblem:(id:string,message:string)=>base?request<{submitted:boolean}>(`/driver/trips/${encodeURIComponent(id)}/problems`,{method:'POST',body:JSON.stringify({message})}):demoProblem(id,message),
  markNotificationsRead:()=>base?request<{ok:boolean}>('/driver/notifications/read',{method:'PATCH'}):Promise.resolve({ok:true}),
}
