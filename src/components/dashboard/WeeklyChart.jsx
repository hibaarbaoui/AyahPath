import { Trans } from "@/lib/i18n";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
export function WeeklyChart({ data }) {
    const empty = !data.some((d) => d.count > 0);
    return (<div className="h-52 w-full">
      {empty ? (<div className="flex h-full items-center justify-center rounded-xl border border-dashed border-border text-center text-[0.8rem] text-muted-foreground"><Trans text="Your activity will appear here once you start reading."/></div>) : (<ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 4, left: -22, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false}/>
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false}/>
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false}/>
            <Tooltip cursor={{ fill: "hsl(var(--secondary))" }} contentStyle={{
                borderRadius: 12,
                border: "1px solid hsl(var(--border))",
                background: "hsl(var(--popover))",
                fontSize: 12,
            }} formatter={(value) => [value, <Trans text="Actions"/>]}/>
            <Bar dataKey="count" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} maxBarSize={34}/>
          </BarChart>
        </ResponsiveContainer>)}
    </div>);
}
export default WeeklyChart;
