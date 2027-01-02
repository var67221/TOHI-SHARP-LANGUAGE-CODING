fn main() {
    let mut x: f64 = 0.125;
    for _ in 0..30_000_000 {
        x = x * 0.99999999 + 0.00000002;
    }
    println!("{}", x);
}
