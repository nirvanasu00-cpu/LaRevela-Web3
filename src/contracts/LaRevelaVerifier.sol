// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title LaRevelaVerifier
 * @dev 用于网站域名所有权验证的智能合约。
 * 实现了 Web2.5 架构中的链上存证环节。
 */
contract LaRevelaVerifier {
    // 合约管理员
    address public owner;
    
    // 验证单次网站所需的费用 (例如：0.01 ETH)
    uint256 public verificationFee = 0.01 ether;

    // 存储域名哈希的验证状态：domainHash => isVerified
    mapping(bytes32 => bool) public verifiedDomains;

    // 事件：当网站验证成功时抛出，前端根据此事件进行后端同步
    event WebsiteVerified(
        address indexed user, 
        bytes32 indexed domainHash, 
        uint256 timestamp,
        uint256 feePaid
    );

    // 事件：当管理员调整费用时抛出
    event FeeUpdated(uint256 oldFee, uint256 newFee);

    // 修饰符：仅限管理员
    modifier onlyOwner() {
        require(msg.sender == owner, "Not the contract owner");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    /**
     * @dev 核心业务方法：验证网站
     * @param domainHash 域名的 keccak256 哈希值
     */
    function verifyWebsite(bytes32 domainHash) external payable {
        // 1. 检查支付金额是否足够
        require(msg.value >= verificationFee, "Insufficient verification fee");
        
        // 2. 记录验证状态
        verifiedDomains[domainHash] = true;

        // 3. 抛出事件，供前端监听并触发后端同步接口
        emit WebsiteVerified(msg.sender, domainHash, block.timestamp, msg.value);

        // 4. 如果多付了钱，将余款退回给用户
        if (msg.value > verificationFee) {
            payable(msg.sender).transfer(msg.value - verificationFee);
        }
    }

    /**
     * @dev 查询接口：检查域名是否已在链上验证
     * @param domainHash 域名的哈希
     */
    function isVerified(bytes32 domainHash) public view returns (bool) {
        return verifiedDomains[domainHash];
    }

    /**
     * @dev 管理员功能：调整验证费用
     */
    function setVerificationFee(uint256 _newFee) external onlyOwner {
        emit FeeUpdated(verificationFee, _newFee);
        verificationFee = _newFee;
    }

    /**
     * @dev 管理员功能：提取合约内的资金
     */
    function withdraw() external onlyOwner {
        uint256 balance = address(this).balance;
        require(balance > 0, "No funds to withdraw");
        payable(owner).transfer(balance);
    }

    /**
     * @dev 转换域名字符串为 bytes32 哈希的辅助函数（也可以在前端完成）
     */
    function getDomainHash(string memory domain) public pure returns (bytes32) {
        return keccak256(abi.encodePacked(domain));
    }
}
