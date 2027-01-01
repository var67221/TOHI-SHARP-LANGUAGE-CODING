fn main() {
    let mut x: f64 = 1.0;
    let mut v: f64 = 0.0;
    for _ in 0..30_000_000 {
        v -= x * 0.01;
        x += v * 0.01;
    }
    println!("{}", x);
}
