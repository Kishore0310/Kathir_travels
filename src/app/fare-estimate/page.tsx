import { Shell } from '@/components/site'
import { FareEstimator } from '@/components/fare-estimator'
export default function FarePage(){return <Shell><section className="page-hero"><div className="container"><span className="eyebrow">Clear before you go</span><h1>Know your fare.</h1><p>Get a transparent estimate for your next ride. Your final fare is confirmed before travel.</p></div></section><section className="content"><div className="container"><FareEstimator/></div></section></Shell>}
