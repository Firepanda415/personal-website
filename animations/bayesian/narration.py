"""arXiv:2010.09188v6. The Perth tutorial illustrates inference, not the paper's device."""
SCRIPT = {
    "search": [
        "In this two-qubit search, the ideal answer is always one one.",
        "On the device, that answer appears only about two thirds of the time.",
        "Some mistakes happen when the machine reads the qubits.",
        "Can we learn how it misreads them, then correct the distribution?",
    ],
    "bias": [
        "A zero can be reported as a one. A one can also be reported as a zero.",
        "Those mistakes need not happen at the same rate.",
        "Prepare an equal split with a Hadamard gate. Under the paper's model, unequal readout errors shift the balance.",
        "The shift constrains the difference between the rates. It cannot pin down both by itself.",
    ],
    "infer": [
        "Here is the inference step with separate tutorial data from the Perth device.",
        "Each dot is a possible pair of error rates. It predicts how often we would see zero.",
        "Compare the distribution of those predictions with the observed distribution.",
        "Consistent Bayesian inference favors pairs where the observed density is high relative to the predicted density.",
        "The accepted pairs now predict a distribution much closer to the data.",
    ],
    "filter": [
        ("Back on the paper's device, ibmqx2, the authors use 128 batches of 1,024 shots.",
         "Back on the paper's device, I B M Q X two, the authors use a hundred and twenty eight batches of a thousand and twenty four shots."),
        "They use the posterior mean rates to build a readout matrix for each qubit.",
        "Assuming independent readout errors lets them combine the matrices.",
        "They find the valid probability distribution whose noisy prediction best fits the observations.",
    ],
    "result": [
        "Apply that filter to the search from the opening.",
        "At hour zero, the standard calibration filter raises the estimated probability to about 71 percent.",
        "The consistent Bayesian filter gives just over 91 percent.",
        "The circuits have already run. What changed is our estimate of the underlying distribution.",
    ],
    "gates": [
        "The team also tries to learn gate errors.",
        "Two hundred bit flips should return a zero to zero, but even a small chance of a missed flip adds up.",
        "That makes this test especially sensitive to gate errors.",
        "Use its readout estimates on the same search and the corrected probability drops to 84 percent.",
        "The calibration circuit matters because it determines which errors the data can reveal.",
    ],
}
