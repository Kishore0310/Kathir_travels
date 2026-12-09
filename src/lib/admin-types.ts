export type AdminUser={id:string;name:string;email:string;role:string;permissions:string[]}
export type AdminResource='bookings'|'drivers'|'fleet'|'pricing'|'finance'|'roles'
export type AdminRecord=Record<string,string|number|boolean|null|undefined>
export type AdminDashboardData={metrics:{key:string;label:string;value:number;format?:'currency';delta?:string}[];dailyRevenue:{date:string;revenue:number;bookings:number}[]}
export type AdminPageData={rows:AdminRecord[];total:number;page:number;pageSize:number;facets?:Record<string,string[]>}
export type DriverEarningsRow={driverId:string;name:string;trips:number;gross:number;payout:number;period:string}
