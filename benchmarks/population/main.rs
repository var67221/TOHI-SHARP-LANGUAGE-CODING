fn main() {
    let mut x: f64 = 0.125;
    for _ in 0..30_000_000 {
        x = 3.2 * x * (1.0 - x);
    }
    println!("{}", x);
}
