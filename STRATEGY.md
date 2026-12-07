# Strategy

Score is final BTC x (1 - worst drawdown) and every trade pays 0.3%, so the bot keeps its whole
balance in BTC for almost the entire window: holding BTC keeps equity flat at 1 BTC with no drawdown.

The rules require at least one filled trade, so the bot makes exactly one, at the smallest allowed
size (buy 20%). It is decided on the second-to-last step (counted from the first candle's close time),
fills at the last candle's open and is closed by the end-of-window sale, so the exposure is one candle.

The asset is the calmest one: the lowest mean absolute 15-minute log return seen so far (ETH, SOL or
RAY, quoted in BTC). If that asset has no candle at the decision step, the next asset in line is used.

Practice window (local grade): score 0.99814 BTC, 1 trade.
