fn main() {
    let mut x: f64 = 1.0;
    let mut y: f64 = 1.25;
    let mut w: f64 = 0.5;
    let mut v: f64 = 0.0;
    for _ in 0..30_000_000 {
        w -= y * 0.01;
        y += w * 0.01;
        v -= x * 0.01;
        x += v * 0.01;
    }
    println!("{}", x + y);
}
