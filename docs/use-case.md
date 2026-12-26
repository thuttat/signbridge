# Use cases

Describes the existing backend features. For the list of endpoints, see [api-spec.md](api-spec.md).

## Actors

| Actor | Description |
| --- | --- |
| Guest | Not logged in |
| User | Logged in, on the Free or Pro plan |
| QA | Reviews contributed videos and translation proposals |
| System admin | Manages motion jobs and organization contracts |
| Owner | Administrator of an organization |
| Teacher | Manages classes and assigns work |
| Learner | Organization member who completes assigned work |
| VNPay | Sends IPN notifications of payment results |

```mermaid
flowchart LR
    Guest([Guest]) --> UC1[Register, log in]
    Guest --> UC2[Look up dictionary, text to sign]
    User([User]) --> UC3[Study flashcards]
    User --> UC4[Contribute videos]
    User --> UC5[Redeem points for Reward Pro]
    User --> UC6[Buy Pro plan]
    QA([QA]) --> UC7[Review contributions and translations]
    Admin([System admin]) --> UC8[Create and publish motions]
    Admin --> UC9[Activate organization contracts]
    Owner([Owner]) --> UC10[Manage members, seats, classes]
    Teacher([Teacher]) --> UC11[Assign work, view results]
    Learner([Learner]) --> UC12[Complete work, view scores]
    VNPay([VNPay]) --> UC6
```

A User can also do everything a Guest can. A User who creates an organization becomes the Owner of that organization.

## Use case list

| ID | Use case | Actor | Main conditions / rules |
| --- | --- | --- | --- |
| UC1 | Register, log in | Guest | Email and password, or Google. Login is rate-limited |
| UC2 | Look up dictionary, text to sign | Guest | Only returns signs that have data |
| UC3 | Study flashcards | User | The Free plan is limited by topic |
| UC4 | Contribute videos | User | Must accept the terms before uploading |
| UC5 | Redeem points for Reward Pro | User | Enough points; repeated requests do not deduct points twice |
| UC6 | Buy Pro plan | User, VNPay | Access is granted only after an IPN with a correct signature and amount |
| UC7 | Review contributions and translations | QA | Cannot review their own videos |
| UC8 | Create and publish motions | System admin | Video has been approved and has consent for publication |
| UC9 | Activate organization contracts | System admin | Specifies the number of seats and the duration |
| UC10 | Manage members, seats, classes | Owner | Active members occupy seats |
| UC11 | Assign work, view results | Teacher | Only classes they are in charge of |
| UC12 | Complete work, view scores | Learner | Subject to the number of attempts and the due date |