"""Run on a Linux x86-64 host with rustc, blood and clang. Optional 18.0.1 checkout as argv[1]."""
from pathlib import Path
import sys, subprocess as sp, statistics, time, tempfile, random, os, json, math
root=Path(__file__).resolve().parents[1]
data={}
rng=random.Random(19)
if hasattr(os,'sched_getaffinity'):
    os.sched_setaffinity(0,{min(os.sched_getaffinity(0))})
for case in ['oscillator','pair','drift']:
    with tempfile.TemporaryDirectory() as d:
        cwd=root/'benchmarks'/case
        compilers={'TOHI19':['node',root/'cli/tohi.cjs','build','main.tohi'],'Rust':['rustc','-O','main.rs'],'Blood':['blood','build','--release']}
        if len(sys.argv)>1:compilers['TOHI18']=['node',Path(sys.argv[1]).resolve()/'cli/tohi.cjs','build','main.tohi']
        for k,cmd in compilers.items():sp.run(cmd+['-o',Path(d)/k],cwd=cwd,check=True,stdout=sys.stderr)
        stats={k:{'wall_ms':[]} for k in compilers}
        order=list(stats)
        for run in range(13):
            rng.shuffle(order)
            for k in order:
                exe=Path(d)/k
                start=time.perf_counter_ns()
                val=float(sp.check_output([exe],timeout=10))
                elapsed=(time.perf_counter_ns()-start)/1e6
                if run>=2:stats[k]['wall_ms'].append(round(elapsed,4))
                stats[k]['value']=val
            if any(not math.isclose(r['value'],stats['Rust']['value'],abs_tol=5.1e-7,rel_tol=0) for r in stats.values()):raise ValueError(stats)
        for k,s in stats.items():s['median_ms']=statistics.median(s['wall_ms'])
        data[case]=stats
print(json.dumps(data,indent=2))
