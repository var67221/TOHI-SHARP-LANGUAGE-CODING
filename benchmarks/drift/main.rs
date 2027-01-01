fn main() {
    let mut x: f64 = 0.0;
    for _ in 0..30_000_000 {
        x += 0.125;
    }
    println!("{}", x);
}
