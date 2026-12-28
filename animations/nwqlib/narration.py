"""NWQLib 1.0.6.post1, quickstart and how_it_works. See SOURCES.md."""
SCRIPT = {
    "question": [
        "Start with two numbers, one and zero.",
        "A pair of coupled equations tells us how fast they change.",
        "What are their values a tenth of a time unit later?",
        ("With NWQLib, you can ask what a quantum circuit would cost before you build it.",
         "With N W Q Lib, you can ask what a quantum circuit would cost before you build it."),
    ],
    "address": [
        ("LinearDynamics holds the matrix, initial vector and time.",
         "Linear Dynamics holds the matrix, initial vector and time."),
        ("Choose LCHS. It approximates the solution by combining many unitary evolutions.",
         "Choose L C H S. It approximates the solution by combining many unitary evolutions."),
        "The default plan here has 204 branches.",
        "To label them, eight address qubits provide 256 slots. One more qubit holds the system.",
    ],
    "estimate": [
        "So the width is exactly nine logical qubits for this plan.",
        ("But each branch needs controlled operations. The estimate exceeds 133,000 CX gates.",
         "But each branch needs controlled operations. The estimate exceeds a hundred and thirty three thousand C X gates."),
        "That count depends on the construction and comes before routing and optimization.",
        "The total operation count is unavailable. A missing count would be easy to mistake for zero.",
    ],
    "check": [
        ("Now solve that plan on the local Aer simulator.",
         "Now solve that plan on the local Air simulator."),
        "The result includes the scale of the solution, so its length can change.",
        ("For this tiny example, we can also compute the matrix exponential directly with SciPy.",
         "For this tiny example, we can also compute the matrix exponential directly with Sigh Pie."),
        "Subtract the two vectors. The length of the difference is about eight ten-thousandths.",
    ],
    "refine": [
        "What if we tighten the approximation tolerance by a factor of ten?",
        "The new plan needs 396 branches. A circuit would now take ten qubits.",
        "The guide evaluates that finer sum classically.",
        "Here the discrepancy falls by a factor of about fifteen. That improvement depends on the input.",
    ],
    "record": [
        "A plan describes the work. A run records what was submitted and what came back.",
        "Reopen a saved run to continue that same calculation.",
        "A completed result keeps its plan and observations, so you can check how you got the answer.",
    ],
}
