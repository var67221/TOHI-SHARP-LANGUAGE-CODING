"""Run on a Linux x86-64 host with rustc, blood and clang. Optional 19.0.0 and 18.0.1 checkouts as argv[1:3]."""
from pathlib import Path
import sys, subprocess as sp, statistics, time, tempfile, random, os, json, math
root=Path(__file__).resolve().parents[1]
data={}
rng=random.Random(19)
if hasattr(os,'sched_getaffinity'):
    os.sched_setaffinity(0,{min(os.sched_getaffinity(0))})
for case in ['oscillator','pair','drift','smoother','stereo','damped','population']:
    with tempfile.TemporaryDirectory() as d:
        cwd=root/'benchmarks'/case
        compilers={'TOHI20':['node',root/'cli/tohi.cjs','build','main.tohi'],'Rust':['rustc','-O','main.rs'],'Blood':['blood','build','--release']}
        for k,path in zip(['TOHI19','TOHI18'],sys.argv[1:]):compilers[k]=['node',Path(path).resolve()/'cli/tohi.cjs','build','main.tohi']
        for k,cmd in compilers.items():sp.run(cmd+['-o',Path(d)/k],cwd=cwd,check=True,stdout=sys.stderr)
        stats={k:{'bytes':(Path(d)/k).stat().st_size,'wall_ms':[]} for k in compilers}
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
        print(case,{k:s['median_ms'] for k,s in stats.items()},file=sys.stderr)
print(json.dumps(data,indent=2))
